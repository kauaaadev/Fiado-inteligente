import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const pagina = readFileSync(new URL('../public/sistema-de-fiado-pedras-de-fogo/index.html', import.meta.url), 'utf8')
const robots = readFileSync(new URL('../public/robots.txt', import.meta.url), 'utf8')
const sitemap = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8')
const vercel = readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')
const nginx = readFileSync(new URL('../nginx.conf', import.meta.url), 'utf8')

test('página local de SEO traz título, texto e dados estruturados sem script executável', () => {
  assert.match(pagina, /<html lang="pt-BR">/)
  assert.match(pagina, /Sistema de Fiado em Pedras de Fogo – PB \| Fiado Inteligente/)
  assert.match(pagina, /Sistema de fiado para comércios de Pedras de Fogo/)
  assert.match(pagina, /rel="canonical" href="https:\/\/fiado-inteligente\.vercel\.app\/sistema-de-fiado-pedras-de-fogo"/)
  assert.match(pagina, /application\/ld\+json/)
  assert.match(pagina, /"price": "0"/)
  assert.equal((pagina.match(/<script/g) || []).length, 1)
  assert.match(pagina, /<script type="application\/ld\+json">/)
  assert.match(pagina, /href="\/"/)
  assert.match(pagina, /href="\/termos"/)
  assert.match(pagina, /href="\/privacidade"/)
  assert.match(pagina, /href="\/reembolso"/)
  assert.match(pagina, /href="\/seo-pagina\.css"/)
  assert.match(pagina, /href="\/sistema-de-fiado-online"/)
})

test('página geral de SEO cobre o Brasil e aponta para a página local', () => {
  const geral = readFileSync(new URL('../public/sistema-de-fiado-online/index.html', import.meta.url), 'utf8')
  assert.match(geral, /<html lang="pt-BR">/)
  assert.match(geral, /Sistema de Fiado Online Grátis \| Fiado Inteligente/)
  assert.match(geral, /Sistema de fiado online para o seu comércio/)
  assert.match(geral, /rel="canonical" href="https:\/\/fiado-inteligente\.vercel\.app\/sistema-de-fiado-online"/)
  assert.match(geral, /"areaServed": "Brasil"/)
  assert.match(geral, /"@type": "FAQPage"/)
  assert.match(geral, /href="\/seo-pagina\.css"/)
  assert.match(geral, /Atendimento em Pedras de Fogo – PB/)
  assert.equal((geral.match(/<script/g) || []).length, 1)
  assert.match(sitemap, /\/sistema-de-fiado-online/)
  assert.match(vercel, /sistema-de-fiado-online\/index\.html/)
})

test('robots, sitemap e servidores publicam a página local', () => {
  assert.match(robots, /Sitemap: https:\/\/fiado-inteligente\.vercel\.app\/sitemap\.xml/)
  assert.match(sitemap, /\/sistema-de-fiado-online/)
  assert.match(sitemap, /\/sistema-de-fiado-pedras-de-fogo/)
  assert.match(sitemap, /\/termos/)
  assert.match(sitemap, /\/privacidade/)
  assert.match(sitemap, /\/reembolso/)
  assert.match(vercel, /sistema-de-fiado-pedras-de-fogo\/index\.html/)
  assert.match(nginx, /try_files \$uri \$uri\/ \/index\.html/)
})
