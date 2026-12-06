
"use strict";

/*
  ZAVEN AI
  Motor local de respostas em JavaScript.

  Não utiliza API, modelo externo ou servidor de IA.
  O conhecimento é organizado em regras e exemplos.
*/

const input = document.getElementById("userInput");
const messages = document.getElementById("messages");
const chat = document.getElementById("chat");
const welcome = document.getElementById("welcome");

// BASE DE CONHECIMENTO

const knowledge = {

  greetings: {
    patterns: [
      "oi",
      "ola",
      "olá",
      "bom dia",
      "boa tarde",
      "boa noite",
      "eai",
      "e aí"
    ],
    answer:
      "Olá! Sou a ZAVEN AI. Posso conversar sobre tecnologia, programação, computadores e desenvolvimento de sites. O que você gostaria de aprender?"
  },

  identity: {
    patterns: [
      "quem e voce",
      "quem é você",
      "seu nome",
      "o que voce e",
      "o que é você"
    ],
    answer:
      "Sou a ZAVEN AI, uma inteligência experimental desenvolvida em JavaScript. Minha base de conhecimento funciona diretamente no navegador."
  },

  html: {
    patterns: [
      "html",
      "o que e html",
      "o que é html",
      "aprender html",
      "linguagem html"
    ],
    answer:
      "HTML é uma linguagem de marcação usada para estruturar páginas da internet.\n\nExemplo:\n\n<!DOCTYPE html>\n<html>\n<head>\n  <title>Meu site</title>\n</head>\n<body>\n  <h1>Olá, mundo!</h1>\n  <p>Meu primeiro site.</p>\n</body>\n</html>\n\nA tag <h1> cria um título e <p> cria um parágrafo."
  },

  css: {
    patterns: [
      "css",
      "o que e css",
      "o que é css",
      "aprender css",
      "estilo de site"
    ],
    answer:
      "CSS é usado para controlar a aparência de páginas HTML, como cores, tamanhos, espaçamentos e posicionamento.\n\nExemplo:\n\nbody {\n  background: #101010;\n  color: white;\n  font-family: Arial;\n}\n\nEsse código deixa o fundo escuro e o texto branco."
  },

  javascript: {
    patterns: [
      "javascript",
      "java script",
      "js",
      "o que e javascript",
      "o que é javascript",
      "aprender javascript"
    ],
    answer:
      "JavaScript é uma linguagem de programação muito utilizada para criar interatividade em sites e aplicações.\n\nExemplo:\n\nconst nome = \"ZAVEN\";\nconsole.log(\"Olá, \" + nome);\n\nA variável nome guarda um texto. console.log() mostra uma informação no console."
  },

  python: {
    patterns: [
      "python",
      "linguagem python",
      "o que e python",
      "o que é python",
      "aprender python"
    ],
    answer:
      "Python é uma linguagem de programação conhecida por sua sintaxe simples. É usada em automação, desenvolvimento, análise de dados e inteligência artificial.\n\nExemplo:\n\nnome = \"ZAVEN\"\nprint(\"Olá\", nome)\n\nprint() mostra informações na tela."
  },

  php: {
    patterns: [
      "php",
      "linguagem php",
      "o que e php",
      "o que é php"
    ],
    answer:
      "PHP é uma linguagem muito usada no desenvolvimento back-end. Ela pode processar formulários, trabalhar com bancos de dados e gerar páginas.\n\nExemplo:\n\n<?php\n$nome = \"ZAVEN\";\necho \"Olá \" . $nome;\n?>"
  },

  sql: {
    patterns: [
      "sql",
      "banco de dados",
      "bancos de dados",
      "o que e sql",
      "o que é sql"
    ],
    answer:
      "SQL é uma linguagem usada para consultar e manipular bancos de dados relacionais.\n\nExemplo:\n\nSELECT * FROM usuarios;\n\nEsse comando consulta todos os registros da tabela usuarios."
  },

  backend: {
    patterns: [
      "backend",
      "back-end",
      "desenvolvimento backend",
      "desenvolvimento back end"
    ],
    answer:
      "Back-end é a parte de uma aplicação responsável pela lógica do servidor, processamento de informações, autenticação e comunicação com bancos de dados.\n\nLinguagens comuns: JavaScript com Node.js, PHP, Python, Java e C#."
  },

  frontend: {
    patterns: [
      "frontend",
      "front-end",
      "desenvolvimento frontend",
      "desenvolvimento front end"
    ],
    answer:
      "Front-end é a parte de uma aplicação com a qual o usuário interage.\n\nAs tecnologias mais comuns são:\n\nHTML: estrutura.\nCSS: aparência.\nJavaScript: interatividade."
  },

  ram: {
    patterns: [
      "ram",
      "memoria ram",
      "memória ram",
      "o que e ram",
      "o que é ram"
    ],
    answer:
      "RAM é a memória de trabalho do computador. Ela guarda temporariamente informações dos programas que estão sendo utilizados. Quando o computador é desligado, os dados armazenados nela são perdidos."
  },

  cpu: {
    patterns: [
      "cpu",
      "processador",
      "o que e cpu",
      "o que é cpu"
    ],
    answer:
      "A CPU é o processador do computador. Ela executa instruções e realiza operações necessárias para o funcionamento dos programas."
  },

  gpu: {
    patterns: [
      "gpu",
      "placa de video",
      "placa de vídeo",
      "o que e gpu",
      "o que é gpu"
    ],
    answer:
      "GPU é o processador gráfico. Ela é especializada em processar imagens, gráficos e outras operações paralelas. É muito utilizada em jogos, edição de vídeo e inteligência artificial."
  },

  internet: {
    patterns: [
      "internet",
      "como funciona a internet",
      "o que e internet",
      "o que é internet"
    ],
    answer:
      "A internet é uma rede mundial que conecta dispositivos. Ela permite trocar informações usando tecnologias e protocolos como IP, TCP, DNS e HTTP."
  },

  website: {
    patterns: [
      "criar site",
      "como criar um site",
      "desenvolver site",
      "fazer um site"
    ],
    answer:
      "Para criar um site básico, você pode começar com três arquivos:\n\nindex.html — estrutura da página.\nstyle.css — aparência.\nscript.js — funcionalidades.\n\nO HTML organiza o conteúdo, o CSS estiliza e o JavaScript adiciona interatividade."
  },

  function: {
    patterns: [
      "funcao em javascript",
      "função em javascript",
      "o que e funcao",
      "o que é função",
      "function"
    ],
    answer:
      "Uma função é um bloco de código que pode ser executado quando você precisa dele.\n\nExemplo:\n\nfunction saudacao() {\n  console.log(\"Olá!\");\n}\n\nsaudacao();\n\nA função é criada com function e executada quando escrevemos saudacao()."
  },

  variable: {
    patterns: [
      "variavel",
      "variável",
      "o que e variavel",
      "o que é variável"
    ],
    answer:
      "Uma variável é um espaço usado para guardar um valor.\n\nExemplo em JavaScript:\n\nlet idade = 15;\nconst nome = \"ZAVEN\";\n\nlet permite alterar o valor. const cria uma variável que não pode ser reatribuída."
  },

  array: {
    patterns: [
      "array",
      "vetor",
      "lista em javascript",
      "lista em python"
    ],
    answer:
      "Um array é uma estrutura que guarda vários valores em uma única variável.\n\nExemplo em JavaScript:\n\nconst empresas = [\"ZAVEN\", \"Google\", \"Microsoft\"];\n\nconsole.log(empresas[0]);\n\nO índice 0 representa o primeiro elemento."
  },

  loop: {
    patterns: [
      "loop",
      "for",
      "while",
      "repeticao",
      "repetição"
    ],
    answer:
      "Um loop permite repetir um bloco de código.\n\nExemplo em JavaScript:\n\nfor (let i = 1; i <= 5; i++) {\n  console.log(i);\n}\n\nEsse código mostra os números de 1 até 5."
  },

  cybersecurity: {
    patterns: [
      "ciberseguranca",
      "cibersegurança",
      "seguranca digital",
      "segurança digital",
      "cybersecurity"
    ],
    answer:
      "Cibersegurança é a área da tecnologia dedicada a proteger sistemas, redes, dispositivos e informações contra acessos não autorizados e ataques.\n\nAlguns assuntos importantes são:\n\n- Segurança de redes.\n- Proteção de senhas.\n- Controle de acesso.\n- Atualizações de software.\n- Análise de vulnerabilidades em ambientes autorizados."
  },

  github: {
    patterns: [
      "github",
      "o que e github",
      "o que é github",
      "subir arquivos",
      "upar arquivos"
    ],
    answer:
      "GitHub é uma plataforma para armazenar projetos e acompanhar alterações no código usando Git.\n\nVocê pode enviar arquivos HTML, CSS e JavaScript para um repositório e publicar sites com GitHub Pages."
  },

  help: {
    patterns: [
      "o que voce sabe",
      "o que você sabe",
      "assuntos",
      "ajuda",
      "pode me ensinar"
    ],
    answer:
      "Minha base inicial contém conhecimentos sobre:\n\n- HTML, CSS e JavaScript.\n- Python e PHP.\n- SQL e bancos de dados.\n- Desenvolvimento front-end e back-end.\n- Computadores e hardware.\n- Internet e redes.\n- Conceitos de cibersegurança.\n- GitHub e criação de sites.\n\nFaça uma pergunta sobre um desses assuntos."
  }
};


// NORMALIZAÇÃO DE TEXTO

function normalize(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}


// IDENTIFICAR CONHECIMENTO

function findKnowledge(message) {
  const normalizedMessage = normalize(message);

  for (const topic of Object.values(knowledge)) {
    for (const pattern of topic.patterns) {
      const normalizedPattern = normalize(pattern);

      if (
        normalizedMessage === normalizedPattern ||
        normalizedMessage.includes(normalizedPattern)
      ) {
        return topic.answer;
      }
    }
  }

  return null;
}


// RESPOSTAS PARA PERGUNTAS SIMPLES

function understandQuestion(message) {
  const text = normalize(message);

  if (text.includes("obrigado") || text.includes("obrigada")) {
    return "Por nada! Pode continuar perguntando. Estou aqui para ajudar com tecnologia e programação.";
  }

  if (text.includes("tudo bem")) {
    return "Tudo certo! Sobre qual assunto de tecnologia vamos conversar?";
  }

  if (text.includes("qual sua funcao")) {
    return "Minha função é responder perguntas com base nas informações e regras programadas na minha base de conhecimento.";
  }

  if (text.includes("quem criou voce")) {
    return "Sou um projeto experimental chamado ZAVEN AI. Meu funcionamento foi programado em JavaScript.";
  }

  if (text.includes("programar")) {
    return "Programar significa escrever instruções para um computador executar tarefas. Podemos usar linguagens como JavaScript, Python, PHP e C#.";
  }

  if (text.includes("linguagem de programacao")) {
    return "Uma linguagem de programação permite escrever instruções para um computador. Exemplos: JavaScript, Python, PHP, C#, Java e C++.";
  }

  if (text.includes("inteligencia artificial")) {
    return "Inteligência artificial é uma área da computação que desenvolve sistemas capazes de realizar tarefas que normalmente exigiriam capacidades como reconhecimento de padrões, previsão e compreensão de linguagem. Esta versão da ZAVEN usa regras programadas, não uma rede neural treinada.";
  }

  return null;
}


// MOTOR PRINCIPAL

function generateResponse(message) {
  const knownAnswer = findKnowledge(message);

  if (knownAnswer) {
    return knownAnswer;
  }

  const simpleAnswer = understandQuestion(message);

  if (simpleAnswer) {
    return simpleAnswer;
  }

  return "Ainda não tenho conhecimento suficiente para responder a essa pergunta com segurança. Minha base atual é limitada e precisa ser ampliada com novos conhecimentos e exemplos. Tente perguntar sobre HTML, CSS, JavaScript, Python, PHP, SQL ou tecnologia.";
}


// CRIAR MENSAGEM NA TELA

function addMessage(text, type) {
  const message = document.createElement("div");
  message.className = "message";

  const avatar = document.createElement("div");
  avatar.className = "avatar " +
    (type === "user" ? "user-avatar" : "ai-avatar");

  avatar.textContent = type === "user" ? "U" : "N";

  const content = document.createElement("div");
  content.className = "message-content";

  const name = document.createElement("span");
  name.className = "message-name";
  name.textContent = type === "user" ? "Você" : "ZAVEN AI";

  const body = document.createElement("div");
  body.textContent = text;

  content.appendChild(name);
  content.appendChild(body);

  message.appendChild(avatar);
  message.appendChild(content);

  messages.appendChild(message);

  chat.scrollTop = chat.scrollHeight;
}


// ENVIAR MENSAGEM

function sendMessage() {
  const message = input.value.trim();

  if (!message) return;

  welcome.style.display = "none";

  addMessage(message, "user");

  input.value = "";
  input.style.height = "auto";

  const response = generateResponse(message);

  // Pequena pausa para organizar a conversa
  setTimeout(() => {
    addMessage(response, "ai");
  }, 350);
}


// ENTER PARA ENVIAR

input.addEventListener("keydown", function(event) {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});


// AUMENTAR ALTURA DO CAMPO

input.addEventListener("input", function() {
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 150) + "px";
});
