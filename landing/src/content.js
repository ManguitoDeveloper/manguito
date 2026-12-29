// Every word of the page, in English and Spanish. Edit them here. How they should sound: ../brand/voice/VOICE.md
const t = (en, es) => ({ en, es });
/** The one word of a title that is written by hand (../brand/font/hand). One for each title, only in the big ones. */
const written = (word) => `<i class="hand">${word}</i>`, mark = (sign) => (sign ? `<span class="mark">${sign}</span>` : "");
export const byHand = (title) => title.replace(/(¡?)(Hello there|Hola)!|Hello|Hola|Thanks|Gracias|\bidea\b/, (found, open, greeting) => (greeting ? `<span class="greeting">${mark(open)}${written(greeting)}${mark("!")}</span>` : written(found)));
export const mail = "hello@manguito-dev.com", github = "https://github.com/ManguitoDeveloper", linkedin = "https://www.linkedin.com/in/manguito-dev/", whatsapp = "584243562764", cv = t("Daniel-Hernandez-CV.pdf", "Daniel-Hernandez-CV-ES.pdf");

/** Where the page lives, like "https://example.com", without a slash at the end. Empty: there is no address yet. WhatsApp and LinkedIn only show the picture (share.mjs) once this is filled in. */
export const site = "https://manguito-dev.com";
/** The address of the small server that receives messages, voice notes and meetings. Empty: there is none yet, and visitors only see what works without it (post.js). */
export const server = "";
export const booking = "/api";
/** The public key of the check that a person is booking. It only works on the host of `site`. */
export const turnstileKey = "0x4AAAAAAHLlLFmDed7D_VoW";
/** When he can meet, in Venezuelan time, while there is no server that reads his calendar. */
export const hours = [9, 10.5, 14, 16];

export const hub = {
  title: t("Hello there! I'm Daniel.", "¡Hola! Soy Daniel."), question: t("What are we building?", "¿Qué vamos a hacer?"),
  text: t("You know what you need, and I know how to make it: the app, the server and everything that keeps it running.", "Tú sabes lo que necesitas y yo sé cómo hacerlo: la app, el servidor y todo lo que la mantiene funcionando."),
  ask: t("First, tell me who you are", "Primero, cuéntame quién eres"),
};

/** The same five for everyone, Crediscore first. */
export const projects = [
  { act: "greet", name: t("Crediscore", "Crediscore"), kind: t("Fintech app", "App fintech"), year: t("2026", "2026"), picture: "assets/crediscore.svg", from: "50% 42%", wide: "assets/crediscore-wide.svg", stores: { play: "https://play.google.com/store/apps/details?id=crediscore.ve.app", apple: "https://apps.apple.com/ve/app/crediscore/id6773458268" },
    text: t("It's in my hands every day, from the button to the database. Keep one eye on it, because it's getting better.", "La tengo en mis manos todos los días, del botón a la base de datos. Échale un ojo, que se está poniendo mejor.") },
  { act: "orders", name: t("manguito-code-agency", "manguito-code-agency"), kind: t("Open source", "Código abierto"), year: t("2026", "2026"), picture: "assets/agency.webp", from: "left", repo: "https://github.com/manguito-code-agency/manguito-code-agency",
    text: t("How I work with agents, written down and open source: a plan you approve, the build, then a review. It runs on Claude Code and Antigravity out of the box.", "Mi forma de trabajar con agentes, escrita y de código abierto: un plan que tú apruebas, la construcción y después una revisión. Funciona con Claude Code y Antigravity apenas lo instalas.") },
  { act: "ball", name: t("PokeCode", "PokeCode"), kind: t("Herdr extension", "Extensión para Herdr"), year: t("2026", "2026"), picture: "assets/pokecode-still.webp", film: "assets/pokecode.mp4", from: "20% 72%", repo: `${github}/pokecode-herdr`,
    text: t("An extension for Herdr that turns your Claude Code and Antigravity agents into characters walking on a map, so you see at a glance who's busy and who's waiting for you. It's already out, and Herdr's gallery is next.", "Una extensión para Herdr que convierte tus agentes de Claude Code y Antigravity en personajes que caminan por un mapa, y de un vistazo ves quién está ocupado y quién te espera. Ya salió, y ahora le toca la galería de Herdr.") },
  { act: "notes", name: t("Valencia Heritage", "Patrimonio de Valencia"), kind: t("Public archive", "Archivo público"), year: t("2026", "2026"), picture: "assets/heritage.webp", live: "https://patrimonio-arquidiocesis-valencia.arq-hillary-ruiz.workers.dev", repo: `${github}/valencia-archdiocese-heritage-inventory`,
    text: t("Students drop a PDF in a Drive folder. GitHub Actions stamps a QR code inside it and puts it online in about two minutes. The code is public.", "Los estudiantes sueltan un PDF en una carpeta de Drive. GitHub Actions le pone un código QR y lo publica en unos dos minutos. El código es público.") },
  { act: "hide", name: t("The ones behind the curtain", "Las que están detrás del telón"), kind: t("Private work", "Trabajo privado"), year: t("2024 to 2026", "2024 a 2026"), big: t("?", "?"), under: t("ask me about them", "pregúntame por ellas"),
    text: t("Made for my old employers. Some still haven't launched, and others aren't mine to show. Ask me about them and I'll tell you what I'm allowed to.", "Las hice para trabajos anteriores. Algunas todavía no han salido, y otras no son mías para mostrarlas. Pregúntame y te cuento hasta donde puedo.") },
];

/** The toolbox, the same on the tech page and on the hiring page. A tool is its name and its logo in logos/, or the letters of a key when it has no logo of its own. */
export const stack = {
  title: t("What I build it with", "Con qué lo hago"), hint: t("Pick one and it's the next out of the box.", "Elige una y es la próxima que sale de la caja."),
  groups: [
    { name: t("Mobile apps", "Apps móviles"), tools: [["TypeScript", "typescript"], ["React Native", "react"], ["Expo", "expo"], ["Unistyles", "unistyles"], ["Reanimated", "reanimated"], ["Skia", "skia"], ["TanStack Query", "tanstack-query"], ["Zustand", "zustand"]],
      text: t("What I do every day. One codebase for iPhone and Android, started from a template I built and keep improving.", "Lo que hago todos los días. Un solo código para iPhone y Android, a partir de una plantilla que hice yo y que sigo mejorando.") },
    { name: t("Websites", "Páginas web"), tools: [["Angular", "angular"], ["React", "react"], ["Next.js", "next-js"], ["Astro", "astro"], ["CSS", "css"], ["Sass", "sass"], ["Tailwind", "tailwind"], ["RxJS", "rxjs"]],
      text: t("Angular and I have been together since 2022. Next.js and Astro know about it, and everyone gets along.", "Angular y yo estamos juntos desde 2022. Next.js y Astro lo saben, y todos nos llevamos bien.") },
    { name: t("Servers", "Servidores"), tools: [["Node.js", "node-js"], ["Bun", "bun"], ["NestJS", "nestjs"], ["Fastify", "fastify"], ["Prisma", "prisma"], ["TypeORM", "typeorm"], ["Better Auth", "better-auth"], ["OAuth", "oauth"], ["Zod", "zod"], ["Java", "java"], ["PHP", "php"], ["Zend", "zend"], ["CodeIgniter 2", "codeigniter"], ["Python", "python"]],
      text: t("NestJS or Fastify these days. I grew up on Java and PHP, so your old system and I will have things to talk about.", "Ahora NestJS o Fastify. Crecí con Java y PHP, así que tu sistema viejo y yo vamos a tener de qué hablar.") },
    { name: t("Databases", "Bases de datos"), tools: [["PostgreSQL", "postgresql"], ["Redis", "redis"], ["MySQL", "mysql"], ["SQL Server", "sql-server"], ["MongoDB", "mongodb"], ["Firebase", "firebase"]],
      text: t("PostgreSQL, please. It checks who you are before it shows you anything, even when the app forgets to.", "PostgreSQL, por favor. Revisa quién eres antes de mostrarte algo, aunque a la app se le olvide.") },
    { name: t("AI agents", "Agentes de IA"), tools: [["Claude Code", "claude-code"], ["Antigravity", "antigravity"], ["Herdr", "herdr"], ["manguito-code-agency", "manguito-code-agency"]],
      text: t("One plans, a few build and one complains about the code. On my screen they walk around a little map while they work. I still test it all by hand.", "Uno planifica, varios construyen y uno se queja del código. En mi pantalla caminan por un mapita mientras trabajan. Igual lo pruebo todo a mano.") },
    { name: t("Hosting and releases", "Publicación"), tools: [["Cloudflare Workers", "cloudflare-workers"], ["GitHub Actions", "github-actions"], ["EAS", "eas"], ["Docker", "docker"], ["Maestro", "maestro"], ["Playwright", "playwright"], ["Jest", "jest"], ["Vitest", "vitest"]],
      text: t("The linter, the type checks and the tests run on every pull request, so your reviewer can look at the idea and not the typos. App builds start from GitHub too. If hosting is up to me I pick Cloudflare: one less server to patch.", "El linter, los tipos y las pruebas corren en cada pull request, así quien revisa se fija en la idea y no en los errores de tipeo. Las versiones de la app también salen desde GitHub. Si el hosting lo elijo yo, uso Cloudflare: un servidor menos que actualizar.") },
    { name: t("Design and 3D", "Diseño y 3D"), tools: [["Three.js", "three-js"], ["Blender", "blender"], ["Figma", "figma"], ["Affinity", "affinity"], ["Illustrator", "illustrator"], ["Photoshop", "photoshop"], ["HyperFrames", "hyperframes"], ["ComfyUI", "comfyui"]],
      text: t("I draw it, I animate it and then I build it. The robot on this page was modelled in Blender and runs live on Three.js. Go ahead, play with him. He doesn't bite… right?", "Lo dibujo, lo animo y después lo construyo. El robot de esta página se modeló en Blender y se mueve en vivo con Three.js. Anda, juega con él. No muerde… ¿verdad?") },
  ],
  ink: ["expo", "astro", "next-js", "fastify", "prisma", "better-auth", "three-js", "mysql", "eas", "maestro", "reanimated", "typeorm", "oauth"], // drawn in black: on a dark page they turn white
};

/** Under the tools: the visitor types one that is missing and stretches him until it fits. */
export const missing = {
  title: t("Yours isn't here?", "¿Me falta alguna?"), type: t("Type it here", "Escríbela aquí"), how: t("Then stretch the robot until it fits.", "Después estira al robot hasta que le entre."), go: t("Stretch him for me", "Estíralo por mí"),
  learning: t("Learning {tool}…", "Aprendiendo {tool}…"), more: t("A bit more…", "Un poquito más…"), let: t("Got it. Let go!", "Listo. ¡Suéltalo!"), empty: t("your tool", "tu herramienta"),
  done: t("I started two seconds ago, so I'm still a beginner. Give me a few days with it.", "Empecé hace dos segundos, así que todavía soy principiante. Dame unos días."), known: t("I already use that one. You can stretch him anyway.", "Esa ya la uso. Igual lo puedes estirar."),
  eggs: [{ words: ["emo"], state: "emo", text: t("It's not a phase, mom.", "No es una fase, mamá.") }, { words: ["67", "sixseven", "seissiete"], state: "sixseven", text: t("Six, seven!", "¡Six, seven!") }], // for whoever types these
  also: ["JavaScript", "Expo Router", "Node", "Postgres", "Cloudflare", "PokeCode", "MariaDB", "AngularJS", "Spring Boot", "CodeIgniter", "Express", "jQuery", "Solidity", "React Hook Form", "i18next", "Framer Motion", "Lottie", "anime.js", "GSAP", "SCSS", "LESS", "Bootstrap", "Angular Material", "Canva", "Git", "GitHub", "GitLab", "Jira", "Nginx", "PM2", "Linux", "Turborepo", "MapLibre", "Cypress", "FlashList", "shadcn", "Radix", "Vite", "CASL"], // what he uses too, besides the list
};

export const paths = {
  idea: {
    tab: t("Idea", "Idea"), door: [t("I have an idea", "Tengo una idea"), t("and I'm not sure where to start", "y no sé por dónde empezar"), "idea"], word: t("IDEA", "IDEA"), line: true, pose: "presentleft", second: "thinking", bye: "clap",
    title: t("Go on, tell me about it.", "Dale, cuéntamela."), lead: t("Half an idea is fine, and so is a long voice note. I'll ask questions until I get it, and then we choose what to build first.", "Sirve media idea, y también una nota de voz larguísima. Te hago preguntas hasta entenderla y después escogemos qué hacer primero."),
    parts: [{ title: t("You might be here because…", "Quizás llegaste aquí porque…"), rows: [
      [t("I can't stop thinking about an idea", "Tengo una idea que no me deja dormir"), t("Good sign. We'll find the small piece of it that people would use tomorrow, and I'll build that first.", "Buena señal. Buscamos el pedacito que la gente usaría mañana mismo, y ese lo hago primero."), "sleepless"],
      [t("We still do this by hand", "Esto todavía lo hacemos a mano"), t("Then let's stop. Show me how you do it today, and I'll make something that does the boring part for you. For a hotel, it was a website that took its bookings.", "Entonces vamos a dejar de hacerlo. Muéstrame cómo lo haces hoy, y te hago algo que se encargue de la parte aburrida. Para un hotel fue una página que recibía las reservas."), "by-hand"],
      [t("Nothing I use is connected", "Nada de lo que uso está conectado"), t("Your website, WhatsApp, payments, stock, invoices: most of it can be. Tell me what you use, and I'll get it working together.", "Tu página, WhatsApp, los pagos, el inventario, las facturas: casi todo se puede conectar. Dime qué usas y yo hago que trabaje junto."), "unplugged"],
      [t("My app keeps breaking", "Mi app se cae a cada rato"), t("That's stressful, so let's find the cause first. Once we know it, I'll tell you what needs fixing now and what can wait.", "Eso angustia, así que primero busquemos la causa. Cuando la sepamos, te digo qué hay que arreglar ya y qué puede esperar."), "bug"],
    ] }],
    me: [[t("I'll look after it like it's mine", "La voy a cuidar como si fuera mía"), t("I'm the type who moves a button until it feels right, and who asks how your day goes, because the answer usually changes what I build. It has to look as good as it works.", "Soy de los que mueven un botón hasta que se siente bien, y de los que preguntan cómo es tu día, porque la respuesta casi siempre cambia lo que hago. Tiene que verse tan bien como funciona."), "care"]],
    work: t("Work I've taken care of", "Trabajo que he cuidado"),
    end: { title: t("So, what's the idea?", "Entonces, ¿cuál es la idea?") },
  },
  team: {
    tab: t("Tech team", "Equipo"), door: [t("I lead a tech team", "Dirijo un equipo técnico"), t("and there's more work than hands", "y hay más trabajo que manos"), "team"], word: t("STACK", "STACK"), box: true, line: true, pose: "presentleft", second: "loading", bye: "salute",
    title: t("What's the thing everyone avoids?", "¿Qué es eso que todos evitan?"), lead: t("I'll find out what's causing it, show you a couple of ways out and what each one costs, and take care of the one you choose.", "Busco qué lo causa, te muestro un par de salidas y lo que cuesta cada una, y me encargo de la que escojas."),
    parts: [{ title: t("Things teams usually need a hand with", "En lo que casi siempre hace falta una mano"), rows: [
      [t("Users are upset and we're not sure why", "Los usuarios están molestos y no sabemos por qué"), t("I'll go and ask them. Then I'll start with the small thing that would make their day.", "Voy y les pregunto. Después empiezo por esa cosa pequeña que les alegraría el día."), "upset"],
      [t("There's a part of the code nobody wants to touch", "Hay una parte del código que nadie quiere tocar"), t("I'll read it before I judge it. Then I'll clean it up a bit at a time, while your team keeps shipping.", "La leo antes de juzgarla. Después la voy limpiando de a poco, mientras tu equipo sigue sacando cosas."), "hands-off"],
      [t("Something's failing and users are waiting", "Algo está fallando y los usuarios esperan"), t("First I get it working for them again. Then I find out why it happened, so you don't have the same day next month.", "Primero hago que les vuelva a funcionar. Después busco por qué pasó, para que no te toque el mismo día el mes que viene."), "urgent"],
      [t("I can't keep an eye on everything", "No puedo estar pendiente de todo"), t("You won't have to with this one. You'll know how it's going without asking, and I'll tell you early if something changes.", "De esto no vas a tener que estarlo. Vas a saber cómo va sin preguntar, y te aviso temprano si algo cambia."), "watch"],
    ] }],
    me: [[t("Good on the inside and on the outside", "Bien por dentro y por fuera"), t("The next person to open my code should understand it, and the next person to open the app should enjoy it. I look after both, and I only bring in something new once I've tested it away from your product.", "Quien abra mi código después debería entenderlo, y quien abra la app debería disfrutarla. Cuido las dos cosas, y solo traigo algo nuevo cuando ya lo probé lejos de tu producto."), "quality"], [t("I share what I know, and I ask what I don't", "Comparto lo que sé y pregunto lo que no"), t("If I've already worked something out, I'll show whoever needs it. And if I don't understand something I ask, even when it sounds like a basic question.", "Si ya resolví algo, se lo muestro a quien le haga falta. Y si no entiendo algo pregunto, aunque parezca una pregunta básica."), "ask"]],
    work: t("Come and have a look", "Pasa y mira"),
    end: { title: t("What can I take off your hands?", "¿Qué te puedo quitar de encima?") },
  },
  hiring: {
    tab: t("Hiring", "Contratar"), door: [t("I'm hiring", "Estoy contratando"), t("and I want to choose well", "y quiero elegir bien"), "user-search"], word: t("HIRE", "FÍCHAME"), box: true, pose: "presentleft", second: "neutral", bye: "thanks",
    title: t("Hello, and thanks for stopping by.", "Hola, y gracias por pasar."), lead: t("I'm a full-stack mobile developer with four years of work in banking, fintech, clinics and hotels. I speak English at C2, and Spanish is my first language.", "Soy desarrollador móvil full-stack, con cuatro años de trabajo en banca, fintech, clínicas y hoteles. El español es mi idioma y hablo inglés C2."),
    parts: [{ title: t("Where I've been so far", "Por dónde he pasado"), jobs: [
      [t("Jun 2026 to now", "Jun 2026 a hoy"), t("Full-Stack Mobile Developer", "Desarrollador móvil full-stack"), t("Crediscore", "Crediscore"), t("I build the app and part of what's behind it: signing in, proving you're really you, paying, the part businesses use, and a new look for all of it. It even updates itself now, without standing in line at the stores.", "Hago la app y parte de lo que hay detrás: entrar, demostrar que tú eres tú, pagar, la parte que usan los negocios y un nuevo diseño para todo eso. Ahora hasta se actualiza sola, sin hacer cola en las tiendas."), "mobile-code"],
      [t("Apr to Aug 2026", "Abr a ago 2026"), t("Software Consultant, part-time", "Consultor de software, a medio tiempo"), t("A European consultancy", "Una consultora europea"), t("I came in part-time and did a great part of the rebuild of a platform for companies, with their team next to me. Accounts, permissions, search, reports, the admin side and a plan to move the old data. Whose is it? I signed a paper, so my lips are sealed.", "Entré a medio tiempo e hice gran parte de la renovación de una plataforma para empresas, con su equipo al lado: cuentas, permisos, búsqueda, reportes, la parte de administración y un plan para mudar los datos viejos. ¿De quién es? Firmé un papel, así que mis labios están sellados."), "consultant"],
      [t("May 2025 to Jun 2026", "May 2025 a jun 2026"), t("Full-Stack Developer", "Desarrollador full-stack"), t("Esthetiqo", "Esthetiqo"), t("Four mobile apps for their clients, front end only, in under four months and ready to plug into each client's API. I also took care of every platform and premium landing page they handed me, from the screen to the database.", "Cuatro apps móviles para sus clientes, solo el front-end, en menos de cuatro meses y listas para enchufarse a la API de cada uno. También cuidé cada plataforma y landing page premium que me pusieron en las manos, desde la pantalla hasta la base de datos."), "full-stack"],
      [t("Dec 2024 to now", "Dic 2024 a hoy"), t("Freelance Web Developer", "Desarrollador web freelance"), t("Clínica Terré, Dr. Carlos Camus, OVR Hotel", "Clínica Terré, Dr. Carlos Camus, OVR Hotel"), t("A clinic, a doctor and a hotel. The clinic got a tool that finds you a hair loss treatment, the doctor a questionnaire that does its own math, and the hotel a website that took bookings.", "Una clínica, un doctor y un hotel. La clínica tiene una herramienta que te busca un tratamiento para la caída del cabello, el doctor un cuestionario que saca sus propias cuentas, y al hotel le hice una página que recibía reservas."), "web"],
      [t("Dec 2024 to Mar 2025", "Dic 2024 a mar 2025"), t("Programmer", "Programador"), t("Comercializadora 2014", "Comercializadora 2014"), t("The development team was me. I made the warranty and repair system from zero, and a page where customers could check on their repair without calling to ask.", "El equipo de desarrollo era yo. Hice desde cero el sistema de garantías y reparaciones, y una página donde los clientes veían cómo iba la suya sin llamar a preguntar."), "repairs"],
      [t("Sep 2022 to Nov 2024", "Sep 2022 a nov 2024"), t("Application Analyst", "Analista de aplicaciones"), t("Intelix Synergy", "Intelix Synergy"), t("I gave old systems a second life. Java projects got newer versions, a point of sale got sign-in codes, and an online store learned to fit on a phone.", "Les di una segunda vida a sistemas viejos. Los proyectos de Java pasaron a versiones más nuevas, un punto de venta recibió códigos de acceso y una tienda en línea aprendió a caber en un teléfono."), "second-life"],
    ], facts: [[t("Computer Engineering, José Antonio Páez University, first of the 10th semester", "Ingeniería en Computación, Universidad José Antonio Páez, primero del décimo semestre"), "degree"], [t("EF SET English 79/100, C2 Proficient", "Inglés EF SET 79/100, nivel C2"), "languages"]] }],
    me: [[t("What comes with the code", "Lo que viene con el código"), t("Someone who designs, too, and who goes back to improve what already works. If I don't know a tool, I'll try it and tell you honestly if it's any good.", "Alguien que también diseña, y que vuelve a mejorar lo que ya funciona. Si no conozco una herramienta, la pruebo y te digo con honestidad si sirve."), "design"]],
    work: t("What I've been working on", "En lo que he estado trabajando"),
    end: { title: t("Know someone who should see this?", "¿Conoces a alguien que debería ver esto?") },
  },
};

/** The conversation at the end of each page: what he asks is the title of the page's end. */
export const talk = {
  open: t("Open to new work", "Puedo tomar trabajo nuevo"), hear: t("Happy to hear offers", "Con gusto escucho ofertas"), clock: t("It's {time} in Venezuela", "En Venezuela son las {time}"), reply: t("I answer within a day", "Respondo en un día"),
  replies: { whatsapp: t("Let's use WhatsApp", "Mejor por WhatsApp"), tell: t("I'll tell you here", "Te la cuento aquí"), write: t("I'll write to you", "Te escribo"), cv: t("Give me your CV", "Pásame tu CV"), meet: t("Could we book a meeting?", "¿Agendamos una reunión?") },
  answers: { tell: t("Go on, I'm listening.", "Dale, te escucho."), write: t("Go on, I'm listening.", "Dale, te leo."), cv: t("Here it is, all three pages.", "Aquí está, las tres páginas."), meet: t("Sure. When is good for you?", "Claro. ¿Cuándo te queda bien?") }, back: t("Something else", "Otra cosa"),
  hello: { idea: t("Hi Daniel! I have an idea and I'd like to tell you about it.", "¡Hola, Daniel! Tengo una idea y me gustaría contártela."), team: t("Hi Daniel! I saw your page. My team could use a hand.", "¡Hola, Daniel! Vi tu página. A mi equipo le vendría bien una mano."), hiring: t("Hi Daniel! I saw your page and I'd like to talk to you about a job.", "¡Hola, Daniel! Vi tu página y me gustaría hablar contigo sobre un trabajo.") },
  take: t("Download my CV", "Descargar mi CV"), read: t("Just read it", "Solo leerlo"), share: t("Send this page to someone", "Mandarle esta página a alguien"),
  write: {
    label: t("Your message", "Tu mensaje"), hint: { idea: t("So, I had this idea…", "Mira, se me ocurrió…"), team: t("Tell me what's going on…", "Cuéntame qué está pasando…"), hiring: t("Tell me about the job…", "Cuéntame del trabajo…") }, contact: t("Your email or phone, so I can answer", "Tu correo o teléfono, para responderte"),
    ways: { whatsapp: t("WhatsApp", "WhatsApp"), email: t("Email", "Correo"), here: t("Just send it", "Enviar y ya") }, by: { whatsapp: t("Send on WhatsApp", "Enviar por WhatsApp"), email: t("Send by email", "Enviar por correo"), here: t("Send it to Daniel", "Enviárselo a Daniel") }, choose: t("Choose how to send it", "Elegir cómo enviarlo"), sending: t("Sending…", "Enviando…"),
    speak: t("Leave a voice note", "Dejar una nota de voz"), stop: t("Stop recording", "Parar de grabar"), play: t("Listen to it", "Escucharla"), drop: t("Delete the voice note", "Borrar la nota de voz"), deaf: t("I can't hear you. Your browser has to let this page use the microphone.", "No te escucho. Tu navegador tiene que dejar que esta página use el micrófono."),
    got: t("Got it. I'll read it and write back.", "Listo, me llegó. Lo leo y te respondo."), again: t("Send another one", "Enviar otra cosa"), blank: t("There's nothing written yet.", "Todavía no hay nada escrito."), whom: t("Leave me an email or a phone, or I can't answer you.", "Déjame un correo o un teléfono, o no voy a poder responderte."),
    lost: t("It didn't get through. What you wrote is still here.", "No me llegó. Lo que escribiste sigue aquí."), instead: t("Send it on WhatsApp", "Enviarlo por WhatsApp"), rehearsal: t("Only a rehearsal: there's no server yet, so nothing was sent.", "Esto es un ensayo: todavía no hay servidor, así que no se envió nada."),
  },
  meet: {
    looking: t("Looking at my calendar…", "Mirando mi calendario…"), zone: t("Half an hour, in your time: {zone}.", "Media hora, en tu hora: {zone}."), confirm: t("You ask on WhatsApp and I confirm.", "Me la pides por WhatsApp y te confirmo."),
    morning: t("Morning", "Mañana"), afternoon: t("Afternoon", "Tarde"), free: t("free times", "hay horas libres"), full: t("nothing free", "sin horas libres"), change: t("Change", "Cambiar"),
    video: t("Video call", "Videollamada"), phone: t("Call my phone", "Llámame al teléfono"), name: t("Your name", "Tu nombre"), email: t("Your email", "Tu correo"), number: t("Your phone", "Tu teléfono"), noName: t("What's your name?", "¿Cómo te llamas?"), noEmail: t("I need your email to send you the invitation.", "Necesito tu correo para mandarte la invitación."), noPhone: t("I need your phone to call you.", "Necesito tu teléfono para llamarte."),
    note: t("A short note (optional)", "Una nota corta (opcional)"), details: t("Your details go to Cal.com to book the call.", "Tus datos van a Cal.com para agendar la llamada."),
    badName: t("I couldn't use that name. Try writing it another way.", "No pude usar ese nombre. Escríbelo de otra forma."), badEmail: t("That email address looks off. Can you check it?", "Algo no cuadra en ese correo. Revísalo."), badPhone: t("Check your number: I need 7 to 15 digits.", "Revisa tu número: necesito de 7 a 15 dígitos."), badNote: t("I couldn't use that note. Try a shorter one.", "No pude usar esa nota. Prueba con una más corta."),
    taken: t("Someone just took that time. Pick another one.", "Alguien acaba de tomar esa hora. Elige otra."), unsure: t("Your call may be booked. Check your email for the invitation first. If it isn't there, ask me for it on WhatsApp.", "Puede que la llamada haya quedado agendada. Revisa primero si te llegó la invitación al correo; si no, pídemela por WhatsApp."),
    check: t("One more step: tick the box to show you're a person.", "Falta un paso: marca la casilla para confirmar que eres una persona."), unchecked: t("The check that you're a person didn't finish. Press the button to try again.", "La prueba de que eres una persona no terminó. Toca el botón para intentarlo otra vez."),
    book: t("Book the call", "Agendar la llamada"), askFor: t("Ask on WhatsApp", "Pedirla por WhatsApp"), busy: t("One second…", "Un segundo…"), booked: t("See you on {when}. The invitation is on its way.", "Nos vemos el {when}. La invitación va en camino."), asked: t("Send the message on WhatsApp and I'll confirm {when}.", "Envía el mensaje en WhatsApp y te confirmo el {when}."), another: t("Pick another time", "Elegir otra hora"), lost: t("I couldn't book it. Ask me for it on WhatsApp and I'll confirm.", "No la pude agendar. Pídemela por WhatsApp y te confirmo."),
    ask: t("Hi Daniel! I'm {name}. Could we have a video call on {when} ({zone} time)?", "¡Hola, Daniel! Soy {name}. ¿Podemos hacer una videollamada el {when} (hora de {zone})?"), askPhone: t("Hi Daniel! I'm {name}. Could you call me on {when} ({zone} time)? My phone is {phone}.", "¡Hola, Daniel! Soy {name}. ¿Me puedes llamar el {when} (hora de {zone})? Mi teléfono es {phone}."),
  },
};

/** The icons at the foot of the first screen: what each one says, and the message that is already written. */
export const dock = {
  title: t("Ways to reach me", "Cómo contactarme"), whatsapp: t("WhatsApp", "WhatsApp"), mail: t("Email", "Correo"), linkedin: t("LinkedIn", "LinkedIn"), github: t("GitHub", "GitHub"), contact: t("Contact me", "Contáctame"),
  hello: t("Hi Daniel! I saw your page and I'd like to talk to you about something I have in mind.", "¡Hola, Daniel! Vi tu página y me gustaría hablar contigo sobre algo que tengo en mente."), subject: t("Hi Daniel", "Hola, Daniel"),
};

/** The foot of every page. */
export const foot = { thanks: t("Thanks for coming this far.", "Gracias por llegar hasta aquí."), find: t("Find me", "Encuéntrame"), other: t("Were you here for something else?", "¿Venías por otra cosa?"), up: t("Go to the top", "Ir arriba") };

/** The small words of the page itself. */
export const small = {
  title: t("Daniel Hernández, ManguitoDev", "Daniel Hernández, ManguitoDev"), about: t("I make the app, so you don't have to worry about what's behind it.", "Yo hago la app, para que no te preocupes por lo que hay detrás."),
  home: t("Back to the start", "Volver al inicio"), who: t("Who is visiting", "Quién visita"), language: t("Ver en español", "See it in English"), sound: t("Sound", "Sonido"), picture: t("Manguibot, an orange robot with a leaf, waving", "Manguibot, un robot anaranjado con una hoja, saludando"),
  play: [t("Get it on", "Disponible en"), "Google Play"], apple: [t("Download on the", "Descárgala en el"), "App Store"], open: t("Open it", "Ábrelo"), code: t("Read the code", "Lee el código"), copy: t("Copy the link", "Copiar el enlace"), copied: t("Link copied", "Enlace copiado"), subject: t("I have an idea", "Tengo una idea"), screen: t("home screen", "pantalla de inicio"),
};
