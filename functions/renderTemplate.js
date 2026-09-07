// functions/renderTemplate.js
const fs = require("fs");
const path = require("path");
const Handlebars = require("handlebars");

const cache = new Map();

function compileTemplate(fileName) {
  const abs = path.join(__dirname, "templates", fileName);
  if (cache.has(abs)) return cache.get(abs);
  const src = fs.readFileSync(abs, "utf8");
  const tpl = Handlebars.compile(src, { noEscape: true }); // noEscape mantiene HTML
  cache.set(abs, tpl);
  return tpl;
}

function renderTemplate(fileName, data = {}) {
  const tpl = compileTemplate(fileName);   // lanza error si no existe
  return tpl(data);
}

module.exports = { renderTemplate };