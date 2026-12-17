import re
import json
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class Model(BaseModel):
    model_config = ConfigDict(extra="forbid")

    @field_validator("*", mode="after")
    @classmethod
    def valid_xml(cls, v):
        if isinstance(v, str) and re.search(
            r"[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]", v
        ):
            raise ValueError("Geçersiz karakter")
        return v


SCHEMA = json.loads((Path(__file__).resolve().parents[1]/'studio/rights.json').read_text('utf8'))
SECTIONS = SCHEMA['sections']


class Decision(Model):
    status: str = "pending"
    evidence: str = Field(default="",max_length=2500)


class NoteVerification(Model):
    evidence: str = Field(max_length=2500)
    text: str = Field(max_length=150000)
    title: str = Field(max_length=200)
    author: str = Field(max_length=160)
    source: str = Field(max_length=1500)


class Block(Model):
    text: str = Field(max_length=150000)
    kind: Literal[
        "body", "chapter", "sub", "note", "preface", "running", "quote", "verse", "join", "cover"
    ] = "body"
    omit: bool = False
    note_origin: Literal["unknown", "author", "editor", "translator", "library"] = "unknown"
    note_evidence: str = Field(default="", max_length=2500)
    note_verification: NoteVerification | None = None


class Page(Model):
    blocks: list[Block]
    ocr: bool = False
    confidence: int | None = None
    reviewed: bool = False


class Layout(Model):
    font: Literal["serif", "sans-serif"] = "serif"
    align: Literal["justify", "left"] = "justify"
    indent: float = Field(default=1.3, ge=0, le=3)
    leading: float = Field(default=1.6, ge=1, le=2.5)
    spacing: float = Field(default=0.3, ge=0, le=2)
    size: int = Field(default=100, ge=75, le=150)


class Book(Model):
    title: str = Field(min_length=1, max_length=200)
    author: str = Field(min_length=1, max_length=160)
    genre: str = Field(default="Roman", max_length=60)
    source: str = Field(default="", max_length=1500)
    layout: Layout = Field(default_factory=Layout)
    pages: list[Page] = Field(min_length=1, max_length=1000)
    rights: dict[str, Decision] = Field(default_factory=dict)

    @field_validator('rights')
    @classmethod
    def valid_decisions(cls, decisions):
        for key, decision in decisions.items():
            # Older projects may contain blanket permissions for notes.
            if key == "note" and decision.status in ("public_domain", "license", "created"):
                decision.status = "pending"
            if key not in SECTIONS or decision.status not in [*SECTIONS[key]['allow'], 'pending', 'uncertain']:
                raise ValueError('Geçersiz hak kararı.')
        return decisions

    def includes(self, block: Block) -> bool:
        if block.omit or not block.text.strip():
            return False
        if block.kind != "note":
            return True
        check = block.note_verification
        return (
            block.note_origin == "author"
            and bool(block.note_evidence.strip())
            and check is not None
            and check.evidence == block.note_evidence
            and (check.text, check.title, check.author, check.source)
            == (block.text, self.title, self.author, self.source)
        )

    def rights_issues(self):
        present = {b.kind for p in self.pages for b in p.blocks if self.includes(b)}
        tagged = {b.kind for p in self.pages for b in p.blocks if b.text.strip()}
        issues = []
        for key,section in SECTIONS.items():
            decision = self.rights.get(key,Decision())
            if decision.status not in section['allow']:
                issues.append(section['label']+' için karar eksik.')
            elif decision.status in ('absent','excluded'):
                if key in present:
                    issues.append(section['label']+' hâlâ metinde yer alıyor.')
                elif decision.status == 'absent' and key in tagged:
                    issues.append(section['label']+' çıkarılmış olarak işaretlenmeli.')
            elif key == "note" and key not in present:
                issues.append("Doğrulanmış dipnot yok. Dipnot kararını düzeltin.")
            elif not decision.evidence.strip():
                issues.append(section['label']+' için dayanak eksik.')
        return issues
