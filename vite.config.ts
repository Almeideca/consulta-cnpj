/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // publicado em https://almeideca.github.io/consulta-cnpj/
  base: '/consulta-cnpj/',
  test: { environment: 'node' },
})
