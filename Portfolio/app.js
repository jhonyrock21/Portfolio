// A página funciona sem este arquivo: aqui ficam o visor da calculadora, a busca,
// a prova da soma e a luz que segue o mouse. Os textos moram todos no index.html.
(() => {
  const LIGACAO = new Set("a ao as com da das de do dos e em na nas no nos o os para por um uma".split(" "));
  const palavras = (t) =>
    t.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().match(/[a-z0-9]+/g) || [];

  // Distância de edição com troca de letras vizinhas.
  function distancia(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++)
      for (let j = 1; j <= b.length; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
          d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    return d[a.length][b.length];
  }

  function casa(token, palavra) {
    if (palavra === token) return 1;
    if (palavra.startsWith(token)) return 0.9;
    if (token.length >= 3 && palavra.includes(token)) return 0.7;
    const tolera = token.length < 4 ? 0 : token.length <= 6 ? 1 : 2;
    if (!tolera) return 0;
    const erros = Math.min(distancia(token, palavra), distancia(token, palavra.slice(0, token.length)));
    return erros <= tolera ? 0.6 - 0.1 * erros : 0;
  }

  function pontuar(consulta, nome, extras) {
    const tokens = palavras(consulta);
    const uteis = tokens.filter((t) => !LIGACAO.has(t));
    const doNome = palavras(nome);
    const deExtras = palavras(extras);
    const sigla = doNome.filter((p) => !LIGACAO.has(p)).map((p) => p[0]).join("");
    let total = 0;
    for (const t of uteis.length ? uteis : tokens) {
      const pontos = Math.max(
        3 * Math.max(0, ...doNome.map((p) => casa(t, p))),
        Math.max(0, ...deExtras.map((p) => casa(t, p))),
        t.length >= 2 && sigla.startsWith(t) ? 3 : 0,
      );
      if (!pontos) return null;
      total += pontos;
    }
    return total;
  }

  const $ = (id) => document.getElementById(id);
  const agentes = [...document.querySelectorAll(".agente")].map((no) => ({
    no,
    setor: no.closest(".setor").dataset.setor,
    nome: no.querySelector("h4").textContent,
    resumo: no.querySelector(".resumo").textContent,
    estado: no.querySelector(".estado").textContent,
  }));

  // ---------- calculadora ----------
  const teclas = [...document.querySelectorAll(".tecla")];
  const inicial = { numero: $("v-numero").textContent, titulo: $("v-titulo").textContent, texto: $("v-texto").textContent };
  function mostrar(tecla) {
    const i = teclas.indexOf(tecla);
    const a = agentes[i]; // a tecla "=" é a última e não tem agente
    teclas.forEach((t) => t.classList.toggle("acesa", a ? t === tecla : true));
    $("v-numero").textContent = a ? String(i + 1).padStart(2, "0") : inicial.numero;
    $("v-titulo").textContent = a ? a.nome : inicial.titulo;
    $("v-texto").textContent = a ? a.resumo + " " + a.estado + "." : inicial.texto;
    $("v-link").textContent = a ? "Ver funções" : "Ver todos";
    $("v-link").href = tecla.getAttribute("href");
  }
  teclas.forEach((t) =>
    t.addEventListener("click", (e) => {
      e.preventDefault();
      mostrar(t);
    }),
  );

  // ---------- busca e setor ----------
  const campo = $("busca");
  const botoes = [...document.querySelectorAll(".setores button")];
  let setor = "";
  function filtrar() {
    let n = 0;
    for (const a of agentes) {
      const fica = (!setor || a.setor === setor) && pontuar(campo.value, a.nome, a.resumo + " " + a.setor) !== null;
      a.no.hidden = !fica;
      n += fica;
    }
    document.querySelectorAll(".setor").forEach((s) => (s.hidden = !s.querySelector(".agente:not([hidden])")));
    $("vazio").hidden = n > 0;
    $("contagem").textContent = n === 1 ? "1 projeto" : n + " projetos";
  }
  function escolher(valor) {
    setor = valor;
    botoes.forEach((b) => b.setAttribute("aria-pressed", b.dataset.setor === valor));
    filtrar();
  }
  campo.addEventListener("input", filtrar);
  botoes.forEach((b) => b.addEventListener("click", () => escolher(b.dataset.setor)));
  // Vindo do visor, o agente precisa estar na tela mesmo com um filtro ligado.
  $("v-link").addEventListener("click", () => {
    campo.value = "";
    escolher("");
  });

  // ---------- luz que segue o mouse ----------
  if (matchMedia("(hover:hover) and (prefers-reduced-motion:no-preference)").matches) {
    const lanterna = document.querySelector(".lanterna");
    let x, y, pedido;
    addEventListener("pointermove", (e) => {
      [x, y] = [e.clientX, e.clientY];
      pedido ||= requestAnimationFrame(() => {
        pedido = 0;
        lanterna.style.setProperty("--mx", x + "px");
        lanterna.style.setProperty("--my", y + "px");
        const cartao = document.elementFromPoint(x, y)?.closest(".agente");
        if (!cartao) return;
        const area = cartao.getBoundingClientRect();
        cartao.style.setProperty("--x", x - area.left + "px");
        cartao.style.setProperty("--y", y - area.top + "px");
      });
    }, { passive: true });
  }

  // Prova da soma: centavos inteiros, como nos motores fiscais.
  const reais = (c) => (c / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 });
  const linhas = [5231040, 239060, 610580];
  const IMPRESSO = 6867200;
  const prova = document.getElementById("prova");
  const botao = document.getElementById("reler");
  botao.addEventListener("click", () => {
    const certo = prova.classList.toggle("fecha");
    const lido = certo ? 786520 : 785520;
    const soma = linhas.reduce((t, v) => t + v, lido);
    document.getElementById("valor-lido").textContent = reais(lido);
    document.getElementById("soma").textContent = reais(soma);
    document.getElementById("diferenca").textContent = reais(IMPRESSO - soma);
    botao.textContent = certo ? "Voltar ao erro" : "Reler o valor";
    document.getElementById("aviso-prova").textContent = certo
      ? "A soma fecha com o total impresso. Leitura aceita."
      : "A soma não fecha. Leitura bloqueada.";
  });
})();
