// The two lines. Idea has one, short; Tech team has a long one, and a short one behind a button. What an idea includes, how long it takes and who owns what depend on each deal, so nothing here gives a number or a date. What the long line says is what mca really does.
const t = (en, es) => ({ en, es });
export const FULL = ["ear", "scout", "draw", "stamp", "lanes", "review", "back", "check", "try", "notes", "out", "end"];
const END = [t("It's live", "Ya está en vivo"), t("Your team reviewed it, and people are using it. What we learned is written down, so the next one doesn't start from zero.", "Tu equipo la revisó y la gente ya la usa. Lo que aprendimos quedó anotado, así que lo próximo no empieza desde cero.")];
export const lines = {
  idea: {
    tab: t("Idea", "Idea"), order: ["ear", "press", "shop", "out", "end"], keys: true, title: t("How your idea gets out the door", "Cómo sale tu idea a la calle"),
    steps: {
      ear: [t("You tell me", "Me la cuentas"), t("Half an idea is enough to start. I ask until I understand what you need and who's going to use it.", "Con media idea basta para empezar. Te pregunto hasta entender qué necesitas y quién la va a usar.")],
      press: [t("We agree on it", "Nos ponemos de acuerdo"), t("What's included, how long it takes, what it costs and when it becomes yours depend on each deal. We talk it through and put it in writing before I start.", "Qué incluye, cuánto tarda, cuánto cuesta y cuándo pasa a ser tuya depende de cada trato. Lo hablamos y lo dejamos por escrito antes de empezar.")],
      shop: [t("I build it, and you watch it grow", "Yo la hago y tú la ves crecer"), t("I show you what's ready as I go, so you can change your mind while it's still easy.", "Te voy mostrando lo que está listo, para que cambies de opinión cuando todavía es fácil.")],
      out: [t("It goes out", "Sale a la calle"), t("Nothing leaves until you say so. Then it goes to the people it's for, and I stay close while they start using it.", "Nada sale hasta que tú digas. Después llega a la gente para la que es, y yo me quedo cerca mientras empiezan a usarla.")],
      end: [t("It's out there", "Ya está en la calle"), t("People are ordering from their phone, and you see it come in. The code and the accounts pass to you the way we wrote it down.", "La gente pide desde su teléfono y tú ves llegar el pedido. El código y las cuentas pasan a tus manos como quedó por escrito.")],
    },
  },
  team: {
    tab: t("Tech team", "Equipo"), order: ["ear", "shop", "check", "out", "end"], keys: false, title: t("How the work moves", "Cómo se mueve el trabajo"),
    steps: {
      ear: [t("Work comes in", "Entra el trabajo"), t("Users are upset, or something's failing. I find out what's causing it, show you a couple of ways out and what each one costs, and you choose.", "Los usuarios están molestos o algo está fallando. Busco qué lo causa, te muestro un par de salidas y lo que cuesta cada una, y tú escoges.")],
      shop: [t("Everyone gets a job", "A cada quien lo suyo"), t("I give my AI agents their orders: one plans, a few build and one complains about the code. Your team keeps shipping.", "Les doy sus órdenes a mis agentes de IA: uno planifica, varios construyen y uno se queja del código. Tu equipo sigue sacando cosas.")],
      check: [t("It gets checked", "Se revisa"), t("The linter, the type checks and the tests run on every pull request, so your reviewer can look at the idea and not the typos. Then I test it all by hand.", "El linter, los tipos y las pruebas corren en cada pull request, así quien revisa se fija en la idea y no en los errores de tipeo. Después lo pruebo todo a mano.")],
      out: [t("It goes out", "Sale"), t("App builds start from GitHub too. You'll know how it's going without asking, and I'll tell you early if something changes.", "Las versiones de la app también salen desde GitHub. Vas a saber cómo va sin preguntar, y te aviso temprano si algo cambia.")],
      end: END,
    },
    full: {
      ear: [t("The request comes in", "Entra el pedido"), t("This is how I work with my own AI agents. It's my way, not a promise about your team. If the request isn't clear, I ask one short question first.", "Así trabajo yo con mis agentes de IA. Es mi manera, no una promesa sobre tu equipo. Si el pedido no está claro, primero hago una pregunta corta.")],
      scout: [t("The scouts go first", "Primero van a explorar"), t("One reads the code and one reads the web, at the same time. Every fact comes with the file or the link it was in. They can't change anything.", "Uno lee el código y otro lee la web, al mismo tiempo. Cada dato viene con el archivo o el enlace donde estaba. No pueden cambiar nada.")],
      draw: [t("The plan gets written", "Se escribe el plan"), t("Every step says who does it, which files it touches, what it waits for and how it gets tested. The one who plans never builds.", "Cada paso dice quién lo hace, qué archivos toca, qué espera y cómo se prueba. Quien planifica nunca construye.")],
      stamp: [t("Nothing starts without a yes", "Nada empieza sin un sí"), t("Approve, revise or not yet. Only a person's own yes counts, and no answer means not yet. A plan that's still a draft doesn't get built.", "Aprobar, corregir o todavía no. Solo cuenta el sí de una persona, y no contestar es todavía no. Un plan en borrador no se construye.")],
      lanes: [t("Each one in its own lane", "Cada quien en su carril"), t("One builder at a time is the normal way. With lanes on, each gets its own copy of the repo. A piece that's beyond fixing, I throw away. That's my call.", "Lo normal es uno a la vez. Con carriles, cada quien tiene su copia del repo. Si una pieza no tiene arreglo, la boto. Eso lo decido yo.")],
      review: [t("Three looks at once", "Tres miradas a la vez"), t("One always reviews the code. One clicks through the screens. One checks security when it touches sign-in, money or personal data. They read, they don't edit.", "Siempre hay quien revisa el código. Alguien toca las pantallas. Y se revisa la seguridad si toca acceso, dinero o datos personales. Leen, no editan.")],
      back: [t("What fails goes back", "Lo que falla regresa"), t("One pass to fix it all, and then only those points get checked again. Two rounds at most. If something's still open, a person decides.", "Una sola pasada para arreglar todo, y después se revisan solo esos puntos. Dos rondas como mucho. Si algo sigue abierto, decide una persona.")],
      check: [t("The repo's own checks", "Las pruebas del repo"), t("The linter, the types and the tests run once over the finished change, and never two runs at the same time. A red one goes back to the builder.", "El linter, los tipos y las pruebas corren una vez sobre el cambio terminado, y nunca dos a la vez. Si una sale en rojo, regresa a quien la construyó.")],
      try: [t("A person tries it", "La prueba una persona"), t("With the steps to follow and what should happen in each one. Nobody gets asked for a review before this, and every note goes back to the right agent.", "Con los pasos a seguir y lo que debería pasar en cada uno. Antes de esto no se le pide revisión a nadie, y cada nota vuelve al agente correcto.")],
      out: [t("It ships when a person says so", "Sale cuando alguien lo dice"), t("An agent can't decide that. The checks run again, and a red one stops it. Then it's a pull request, reviewed like any other.", "Eso no lo decide un agente. Las pruebas corren otra vez, y una en rojo lo frena. Después es un pull request, y se revisa como cualquier otro.")],
      notes: [t("Notes for next time", "Notas para la próxima"), t("What was decided, and how long each step really took. The next plan reads them. Never passwords or personal data.", "Lo que se decidió y cuánto tardó de verdad cada paso. El próximo plan las lee. Nunca contraseñas ni datos personales.")],
      end: END,
    },
  },
};
export const stepOf = (line, name, long) => (long && lines[line].full?.[name]) || lines[line].steps[name];
export const lamps = t(["Lint", "Types", "Tests"], ["Linter", "Tipos", "Pruebas"]);
export const trades = t(
  { explores: "Explores", researches: "Researches", plans: "Plans", explains: "Explains", designs: "Designs", builds: "Builds", stores: "Builds", reviews: "Reviews", guards: "Guards", tests: "Tests", launches: "Launches", keeps: "Takes notes" },
  { explores: "Explora", researches: "Investiga", plans: "Planea", explains: "Explica", designs: "Diseña", builds: "Construye", stores: "Construye", reviews: "Revisa", guards: "Cuida", tests: "Prueba", launches: "Lanza", keeps: "Anota" },
);
export const says = { more: t("See the whole line", "Ver la línea completa"), less: t("Back to the short one", "Volver a la corta"), next: t("Next", "Siguiente"), before: t("Before", "Anterior"), of: t("of", "de") };
export const again = t("See it again", "Verla otra vez");
/** What the made-up app on the belt says: a fruit shop that takes its orders online. */
const app = (dot, w) => ({ money: (v) => `$${v.replace(".", dot)}`, ...w });
export const shop = {
  en: app(".", { shop: "Fresh fruit", box: ["Today's", "box"], each: "each", order: "See my order", sent: "Order sent", today: "Orders today", one: "Order", wait: "Waiting for the next order", tabs: ["Orders", "Fruit", "People"], week: "This week", sold: "18 sold today", states: ["New", "Packing", "On its way", "Delivered"], fruit: { strawberry: "Strawberries", avocado: "Avocados", orange: "Oranges", banana: "Bananas", blueberry: "Blueberries", watermelon: "Watermelon" } }),
  es: app(",", { shop: "Fruta fresca", box: ["La caja", "de hoy"], each: "cada una", order: "Ver mi pedido", sent: "Pedido enviado", today: "Pedidos de hoy", one: "Pedido", wait: "Esperando el próximo pedido", tabs: ["Pedidos", "Frutas", "Gente"], week: "Esta semana", sold: "18 vendidas hoy", states: ["Nuevo", "Empacando", "En camino", "Entregado"], fruit: { strawberry: "Fresas", avocado: "Aguacates", orange: "Naranjas", banana: "Bananas", blueberry: "Arándanos", watermelon: "Sandía" } }),
};
