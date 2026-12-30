# Security and data handling

Use a rights-cleared sample when reporting a layout defect. Keep copyrighted source scans and personal annotations out of public issues. Review `studio/rights.json` and the publication terms before adding an edition.

## Review boundary

The reader and editor meet at static files. The editor build lives below `/editor/` and uses a relative base. Check navigation by loading that path directly and by refreshing the page after the first visit.

Use the smallest synthetic example that exercises the boundary. Include only the expected outcome and the observed failure in a shared report.
