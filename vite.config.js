import {defineConfig} from 'vite'

// Hash navigation needs no server-side rewrites. Missing files must return 404.
export default defineConfig({base:'./',publicDir:'static',appType:'mpa',server:{fs:{deny:['.env*','**/data/**','**/app/**','**/studio/**','**/.git/**']}}})
