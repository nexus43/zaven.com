"use strict";

/*
 ZAVEN AI — MOTOR DE CONHECIMENTO LOCAL
 --------------------------------------
 Esta versão não usa modelos de IA, APIs ou chaves.
 O conhecimento está organizado em exemplos, conceitos,
 palavras relacionadas, perguntas e respostas.

 IMPORTANTE:
 Adicionar exemplos não transforma este código em um
 modelo como o ChatGPT. Ele funciona como um assistente
 baseado em conhecimento e reconhecimento de perguntas.
 Para aprender assuntos novos, você pode adicionar dados
 aos bancos de conhecimento abaixo.
*/

const ZAVEN = (() => {

    // ==========================================
    // 1. CONFIGURAÇÕES
    // ==========================================

    const CONFIG = {
        nome: "ZAVEN",
        maxMensagens: 30,
        maxHistorico: 20,
        mensagemInicial:
            "Olá! Eu sou a ZAVEN. Posso ajudar com programação, tecnologia, informática e desenvolvimento de sites.",
        respostaDesconhecida:
            "Ainda não tenho conhecimento suficiente para responder isso com segurança. Você pode perguntar de outra forma ou usar outros termos?"
    };

    let quantidadeMensagens = 0;
    let historico = [];
    let processando = false;

    // ==========================================
    // 2. ELEMENTOS DO HTML
    // ==========================================

    const input = document.getElementById("userInput");
    const sendButton = document.getElementById("sendButton");
    const messages = document.getElementById("messages");
    const welcome = document.getElementById("welcome");
    const usage = document.getElementById("usage");
    const limitMessage = document.getElementById("limitMessage");
    const newChatButton = document.getElementById("newChat");
    const clearChatButton = document.getElementById("clearChat");
    const newChatFromLimit = document.getElementById("newChatFromLimit");

    // ==========================================
    // 3. NORMALIZAÇÃO DE TEXTO
    // ==========================================

    function normalizar(texto) {
        return String(texto || "")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^\w\s.+#/-]/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    }

    function separarPalavras(texto) {
        return normalizar(texto)
            .split(" ")
            .filter(palavra => palavra.length > 1);
    }

    // ==========================================
    // 4. DICIONÁRIO DE ABREVIAÇÕES
    // ==========================================

    const abreviacoes = {
        "vc": "voce",
        "vcs": "voces",
        "pq": "porque",
        "q": "que",
        "oq": "o que",
        "oqe": "o que",
        "tb": "tambem",
        "tbm": "tambem",
        "nn": "nao",
        "n": "nao",
        "ss": "sim",
        "blz": "beleza",
        "vlw": "valeu",
        "obg": "obrigado",
        "pfv": "por favor",
        "pf": "por favor",
        "cm": "como",
        "td": "tudo",
        "tlg": "entendeu",
        "sla": "sei la",
        "mds": "meu deus",
        "hj": "hoje",
        "agr": "agora",
        "dps": "depois",
        "qnd": "quando",
        "qto": "quanto",
        "tb": "tambem",
        "eh": "e",
        "ehq": "e que",
        "nss": "nossa",
        "man": "pessoa",
        "mano": "pessoa",
        "site": "site",
        "js": "javascript",
        "html": "html",
        "css": "css",
        "py": "python",
        "php": "php",
        "sql": "sql",
        "bd": "banco de dados",
        "db": "banco de dados",
        "api": "api",
        "ia": "inteligencia artificial",
        "ti": "tecnologia da informacao",
        "pc": "computador",
        "cpu": "processador",
        "gpu": "placa de video",
        "ram": "memoria ram",
        "hd": "disco rigido",
        "ssd": "unidade ssd",
        "url": "endereco da internet",
        "http": "protocolo http",
        "https": "protocolo https",
        "git": "git",
        "github": "github",
        "cmd": "prompt de comando",
        "ide": "ambiente de desenvolvimento",
        "dev": "desenvolvedor",
        "front": "frontend",
        "back": "backend",
        "fullstack": "desenvolvimento frontend backend"
    };

    function expandirAbreviacoes(texto) {
        const palavras = normalizar(texto).split(" ");

        return palavras
            .map(palavra => abreviacoes[palavra] || palavra)
            .join(" ");
    }

    // ==========================================
    // 5. BANCO DE CONHECIMENTO
    // ==========================================

    const conhecimento = [

        // --------------------------------------
        // CONVERSA
        // --------------------------------------

        {
            palavras: ["oi", "ola", "eai", "opa", "bom dia", "boa tarde", "boa noite"],
            resposta: "Olá! Como posso ajudar você hoje?"
        },
        {
            palavras: ["tudo bem", "como voce esta", "como vai"],
            resposta: "Estou funcionando normalmente! E você, o que gostaria de aprender?"
        },
        {
            palavras: ["obrigado", "obrigada", "valeu", "agradeco"],
            resposta: "Por nada! Estou aqui para ajudar."
        },
        {
            palavras: ["quem e voce", "seu nome", "qual seu nome"],
            resposta: "Sou a ZAVEN, uma assistente digital criada para ajudar com tecnologia, informática e programação."
        },
        {
            palavras: ["o que voce sabe", "quais assuntos", "o que pode fazer"],
            resposta: "Posso explicar conceitos de informática, programação, HTML, CSS, JavaScript, Python, PHP, bancos de dados, redes, Git e desenvolvimento web."
        },
        {
            palavras: ["voce e uma ia", "voce e inteligencia artificial"],
            resposta: "Sou um assistente programado em JavaScript, com uma base de conhecimento e um sistema de reconhecimento de perguntas. Não sou um modelo de linguagem treinado como o ChatGPT."
        },

        // --------------------------------------
        // INFORMÁTICA
        // --------------------------------------

        {
            palavras: ["o que e informatica", "definicao informatica"],
            resposta: "Informática é a área que estuda o processamento automático de informações usando computadores e sistemas digitais."
        },
        {
            palavras: ["o que e computador", "definicao computador"],
            resposta: "Computador é um equipamento eletrônico que recebe dados, processa informações e produz resultados."
        },
        {
            palavras: ["o que e hardware", "definicao hardware"],
            resposta: "Hardware é a parte física de um computador. Exemplos: teclado, mouse, monitor, memória RAM, processador e placa-mãe."
        },
        {
            palavras: ["o que e software", "definicao software"],
            resposta: "Software é a parte lógica de um sistema: programas, aplicativos, jogos e sistemas operacionais."
        },
        {
            palavras: ["hardware e software diferenca", "diferenca hardware software"],
            resposta: "Hardware é a parte física do computador. Software são os programas que funcionam nele."
        },
        {
            palavras: ["o que e sistema operacional"],
            resposta: "Sistema operacional é o software principal que gerencia o computador, seus arquivos, programas e dispositivos. Exemplos: Windows, Linux, macOS e Android."
        },
        {
            palavras: ["o que e windows"],
            resposta: "Windows é um sistema operacional desenvolvido pela Microsoft para computadores."
        },
        {
            palavras: ["o que e linux"],
            resposta: "Linux é uma família de sistemas operacionais baseada no kernel Linux. Existem distribuições como Ubuntu, Debian e Fedora."
        },
        {
            palavras: ["o que e memoria ram", "para que serve ram"],
            resposta: "A memória RAM guarda temporariamente os dados que os programas estão usando. Quando o computador é desligado, os dados armazenados nela são perdidos."
        },
        {
            palavras: ["o que e processador", "para que serve cpu"],
            resposta: "O processador, também chamado de CPU, executa instruções e realiza operações necessárias para o funcionamento do computador."
        },
        {
            palavras: ["o que e placa de video", "para que serve gpu"],
            resposta: "A GPU é responsável pelo processamento gráfico. Ela ajuda a gerar imagens, vídeos, interfaces e gráficos de jogos."
        },
        {
            palavras: ["o que e placa mae"],
            resposta: "A placa-mãe é a placa principal do computador. Ela conecta componentes como processador, memória RAM, armazenamento e outros dispositivos."
        },
        {
            palavras: ["o que e ssd"],
            resposta: "SSD é um dispositivo de armazenamento que utiliza memória flash. Ele costuma ser mais rápido que um HD tradicional."
        },
        {
            palavras: ["o que e hd"],
            resposta: "HD é um dispositivo de armazenamento que utiliza discos magnéticos para guardar arquivos, programas e o sistema operacional."
        },
        {
            palavras: ["diferenca ssd hd"],
            resposta: "O SSD usa memória flash e costuma ter maior velocidade. O HD utiliza discos magnéticos e geralmente oferece mais espaço por um custo menor."
        },
        {
            palavras: ["o que e fonte computador"],
            resposta: "A fonte de alimentação converte a energia elétrica e fornece energia aos componentes do computador."
        },
        {
            palavras: ["o que e memoria cache"],
            resposta: "Memória cache é uma memória rápida usada para guardar dados e instruções que podem ser necessários novamente pelo processador."
        },
        {
            palavras: ["o que e periférico"],
            resposta: "Periféricos são dispositivos conectados ao computador. Exemplos: teclado, mouse, impressora, webcam e microfone."
        },

        // --------------------------------------
        // INTERNET E REDES
        // --------------------------------------

        {
            palavras: ["o que e internet"],
            resposta: "Internet é uma rede mundial que conecta computadores, servidores, celulares e outros dispositivos."
        },
        {
            palavras: ["o que e rede de computadores"],
            resposta: "Uma rede de computadores permite que dispositivos se comuniquem e compartilhem informações e recursos."
        },
        {
            palavras: ["o que e ip", "endereco ip"],
            resposta: "Um endereço IP identifica uma interface de rede para permitir a comunicação entre dispositivos. Existem IPv4 e IPv6."
        },
        {
            palavras: ["o que e dns"],
            resposta: "DNS é o sistema que traduz nomes de domínio, como exemplo.com, em endereços IP usados para localizar servidores."
        },
        {
            palavras: ["o que e roteador"],
            resposta: "Roteador é um equipamento que encaminha dados entre redes. Em casa, normalmente conecta sua rede local à internet."
        },
        {
            palavras: ["o que e servidor"],
            resposta: "Servidor é um computador ou programa que fornece serviços ou recursos a outros dispositivos, chamados clientes."
        },
        {
            palavras: ["o que e cliente servidor"],
            resposta: "No modelo cliente-servidor, o cliente faz uma solicitação e o servidor processa essa solicitação e retorna uma resposta."
        },
        {
            palavras: ["o que e hospedagem", "hospedagem de site"],
            resposta: "Hospedagem é um serviço que disponibiliza arquivos e recursos de um site para que ele possa ser acessado pela internet."
        },
        {
            palavras: ["o que e dominio"],
            resposta: "Domínio é o nome usado para acessar um endereço na internet, como exemplo.com."
        },
        {
            palavras: ["o que e url"],
            resposta: "URL é o endereço de um recurso na internet. Pode indicar uma página, imagem, arquivo ou outro conteúdo."
        },
        {
            palavras: ["o que e http"],
            resposta: "HTTP é um protocolo usado para comunicação entre clientes e servidores na web."
        },
        {
            palavras: ["o que e https"],
            resposta: "HTTPS é a versão do HTTP protegida por criptografia TLS, ajudando a proteger os dados transmitidos entre navegador e servidor."
        },
        {
            palavras: ["o que e navegador"],
            resposta: "Navegador é um programa usado para acessar sites. Exemplos: Chrome, Edge, Firefox e Safari."
        },
        {
            palavras: ["o que e browser"],
            resposta: "Browser é outra palavra para navegador de internet."
        },
        {
            palavras: ["o que e wifi"],
            resposta: "Wi-Fi é uma tecnologia que permite conectar dispositivos a uma rede sem usar cabos."
        },
        {
            palavras: ["o que e banda larga"],
            resposta: "Banda larga é uma conexão de internet com capacidade para transmitir dados em velocidades maiores que conexões antigas de baixa velocidade."
        },

        // --------------------------------------
        // HTML
        // --------------------------------------

        {
            palavras: ["o que e html"],
            resposta: "HTML é uma linguagem de marcação usada para estruturar o conteúdo de páginas web. Ela define títulos, parágrafos, imagens, links, formulários e outras partes da página."
        },
        {
            palavras: ["para que serve html"],
            resposta: "HTML serve para organizar o conteúdo de uma página. Ele define elementos como títulos, textos, imagens, links, listas e formulários."
        },
        {
            palavras: ["html e linguagem de programacao"],
            resposta: "HTML é uma linguagem de marcação, não uma linguagem de programação. Ela organiza o conteúdo de páginas web."
        },
        {
            palavras: ["o que e tag html"],
            resposta: "Uma tag HTML define um elemento da página. Exemplo: <p> cria um parágrafo e <h1> cria um título principal."
        },
        {
            palavras: ["para que serve div"],
            resposta: "A tag div cria um contêiner genérico usado para agrupar outros elementos HTML."
        },
        {
            palavras: ["para que serve p html"],
            resposta: "A tag p representa um parágrafo de texto."
        },
        {
            palavras: ["para que serve h1"],
            resposta: "A tag h1 representa o título principal de uma seção ou página."
        },
        {
            palavras: ["para que serve a html", "tag a"],
            resposta: "A tag a cria um link. Exemplo: <a href='https://example.com'>Abrir site</a>."
        },
        {
            palavras: ["para que serve img"],
            resposta: "A tag img exibe uma imagem. O atributo src informa o caminho da imagem e alt fornece uma descrição alternativa."
        },
        {
            palavras: ["para que serve input"],
            resposta: "A tag input cria um campo de entrada de dados, como texto, senha, email ou número."
        },
        {
            palavras: ["para que serve button html"],
            resposta: "A tag button cria um botão que pode executar ações, enviar formulários ou interagir com JavaScript."
        },
        {
            palavras: ["para que serve form"],
            resposta: "A tag form agrupa campos para coletar e enviar informações de um usuário."
        },
        {
            palavras: ["o que e atributo html"],
            resposta: "Atributos fornecem informações ou configurações para elementos HTML. Exemplos: id, class, href, src, alt e type."
        },
        {
            palavras: ["o que e id html"],
            resposta: "O atributo id identifica um elemento de forma única dentro de uma página."
        },
        {
            palavras: ["o que e class html"],
            resposta: "O atributo class permite identificar um ou mais elementos para aplicar estilos CSS ou selecioná-los com JavaScript."
        },
        {
            palavras: ["o que e semantica html"],
            resposta: "HTML semântico usa elementos que descrevem o significado do conteúdo, como header, nav, main, article, section e footer."
        },

        // --------------------------------------
        // CSS
        // --------------------------------------

        {
            palavras: ["o que e css"],
            resposta: "CSS é a linguagem usada para definir a aparência de páginas web: cores, tamanhos, espaçamentos, fontes, posicionamento e layouts."
        },
        {
            palavras: ["para que serve css"],
            resposta: "CSS serve para estilizar páginas HTML, controlando cores, fontes, dimensões, bordas, alinhamento e responsividade."
        },
        {
            palavras: ["o que e seletor css"],
            resposta: "Um seletor CSS identifica quais elementos HTML receberão determinados estilos. Exemplos: p, .classe e #identificador."
        },
        {
            palavras: ["o que e margin"],
            resposta: "margin define o espaço externo ao redor de um elemento."
        },
        {
            palavras: ["o que e padding"],
            resposta: "padding define o espaço interno entre o conteúdo de um elemento e sua borda."
        },
        {
            palavras: ["diferenca margin padding"],
            resposta: "margin cria espaço fora do elemento. padding cria espaço dentro do elemento, entre o conteúdo e a borda."
        },
        {
            palavras: ["o que e flexbox"],
            resposta: "Flexbox é um sistema de layout CSS que facilita organizar elementos em linhas ou colunas e controlar alinhamento e distribuição de espaço."
        },
