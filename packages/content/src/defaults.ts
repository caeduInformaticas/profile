import type { PortfolioContent } from './types';
// Source of truth for DEMO content and build-time SEO. Replace resources via /admin.
// In production, published Firestore document overrides this initial content.
export const demoContent: PortfolioContent = {
  version: 1,
  profile: {
    name: 'Carlos Eduardo Avalos Justiniano', location: 'Bolivia · LATAM',
    email: 'contacto@tu-dominio.com', // DEMO: replace before publishing
    linkedin: 'https://www.linkedin.com/in/carlos-eduardo-avalos-justiniano-0037a61a8/',
    github: 'https://github.com/tu-usuario', resumeUrl: '',
    portraitUrl: '/assets/profile-placeholder.svg', availability: true,
    eyebrow: {es:'PRODUCTO · TECNOLOGÍA · IA APLICADA',en:'PRODUCT · ENGINEERING · APPLIED AI'},
    heroTitle: {es:'Transformo problemas complejos en productos digitales más simples.', en:'Turning complex problems into simpler digital products.'},
    heroDescription: {
      es:'Vengo de construir tecnología, liderar equipos y emprender. Hoy conecto usuarios, negocio e ingeniería para impulsar productos que realmente aporten valor.',
      en:'I bring experience building technology, leading teams and founding products. I connect users, business and engineering to create meaningful digital solutions.'
    },
    headline: {
      es:'Software Development Team Lead | Technical Product Management & Product Ownership | Fintech B2B | Integraciones | IA aplicada',
      en:'Software Development Team Lead | Technical Product Management & Product Ownership | B2B Fintech | Integrations | Applied AI'
    },
    about: {
      es:'Soy ingeniero de software con experiencia liderando equipos de desarrollo, construyendo productos digitales y trabajando directamente con clientes. Como fundador de HomEngine participé en discovery, estrategia, definición de producto y comercialización. En el ámbito fintech he coordinado integraciones, mejoras de experiencia y actividades de investigación con usuarios. Mi siguiente etapa profesional se orienta a Technical Product Management y Product Ownership, uniendo visión de negocio con ejecución técnica.',
      en:'I am a software engineer experienced in development leadership, digital products and direct client collaboration. As the founder of HomEngine, I worked across discovery, strategy, product definition and commercialization. In fintech, I have coordinated integrations, UX improvements and user research initiatives. I am now focusing on Technical Product Management and Product Ownership, connecting business thinking with technical execution.'
    },
    cta: {es:'¿Conversamos sobre producto, tecnología o una oportunidad?', en:'Want to talk product, technology or an opportunity?'}
  },
  projects: [
    {
      id:'homengine', slug:'homengine', category:'product', tags:['Product Discovery','B2B SaaS','Emprendimiento'], cover:'/assets/homengine-demo.svg', featured:true, published:true, year:'2019–2022',
      title:{es:'HomEngine — del problema al producto',en:'HomEngine — from problem to product'},
      summary:{es:'Un emprendimiento para digitalizar la administración de condominios y mejorar la experiencia de residentes y administradores.',en:'A startup focused on digitizing condominium operations for residents and administrators.'},
      problem:{es:'Los administradores dependían de WhatsApp y hojas de cálculo; los residentes tenían poca visibilidad de sus deudas y el registro de accesos era manual.',en:'Administrators relied on WhatsApp and spreadsheets, residents lacked visibility into payments and access logs were manual.'},
      role:{es:'Fundador: entrevistas, estrategia, priorización por valor, ventas, definición funcional y decisiones técnicas.',en:'Founder: interviews, strategy, value-based prioritization, sales, feature definition and technical decisions.'},
      approach:{es:'Conversaciones abiertas y cerradas con administradores, vecinos y portería. Priorización del módulo contable y trazabilidad de accesos según necesidades de diferentes actores.',en:'Open and structured conversations with administrators, residents and gate staff. Prioritizing accounting and access traceability by stakeholder value.'},
      outcome:{es:'El producto fue contratado por un condominio y despertó interés de empresas de seguridad. El ahorro de tiempo fue percibido, pero no está cuantificado.',en:'The product was adopted by a condominium and attracted interest from security companies. Time savings were reported but not quantified.'},
      learnings:{es:'Entender al usuario, al comprador y a quien toma la decisión requiere escuchar perspectivas distintas. Próximo paso: validar métricas de adopción.',en:'Understanding users, buyers and decision makers requires different perspectives. Next step: measure adoption more rigorously.'},
      mediaIds:['homengine-shot','homengine-video']
    },
    {
      id:'fintech', slug:'productos-fintech', category:'engineering', tags:['Fintech B2B','Integraciones','UX'], cover:'/assets/fintech-demo.svg', featured:true, published:true, year:'2022–2026',
      title:{es:'Productos fintech — ingeniería y experiencia',en:'Fintech products — engineering and experience'},
      summary:{es:'Liderazgo de desarrollo e integraciones en soluciones financieras, con colaboración cercana con equipos de producto, diseño y clientes B2B.',en:'Development leadership and integrations in financial products, collaborating closely with product, design and B2B clients.'},
      problem:{es:'Integrar sistemas financieros y reducir fricciones en flujos utilizados por personas y organizaciones.',en:'Integrate financial systems and reduce friction in user and business workflows.'},
      role:{es:'Liderazgo técnico de dos desarrolladores, coordinación de integraciones, feedback con clientes y propuestas de UX.',en:'Technical leadership for two developers, integration coordination, client feedback and UX proposals.'},
      approach:{es:'Dailies y revisiones de código; conversaciones con stakeholders; análisis de flujos de registro y acceso; apoyo en encuestas y métricas.',en:'Daily coordination and code reviews, stakeholder conversations, login-flow improvements and support with surveys and metrics.'},
      outcome:{es:'Se realizaron integraciones y mejoras de acceso. Pendiente: incorporar resultados cuantificables y material autorizado.',en:'Integrations and access improvements were delivered. Pending: quantified impact and approved public artifacts.'},
      learnings:{es:'La mejor solución debe equilibrar las necesidades del cliente, la experiencia del usuario y las restricciones de integración.',en:'Better solutions balance client needs, user experience and integration constraints.'},
      mediaIds:['fintech-shot']
    },
    {
      id:'ai', slug:'ai-lab', category:'ai', tags:['Ollama','Hermes','RAG','Codex'], cover:'/assets/ai-demo.svg', featured:true, published:true, year:'2026',
      title:{es:'AI Lab — agentes y contexto persistente',en:'AI Lab — agents and persistent context'},
      summary:{es:'Exploración personal de agentes, desarrollo con IA y modelos locales para mantener contexto y optimizar recursos.',en:'Personal exploration of AI agents, AI-assisted coding and local models for contextual continuity and resource efficiency.'},
      problem:{es:'Los proyectos largos pierden contexto entre sesiones y pueden requerir reiterar información o consumir recursos de modelos externos.',en:'Long-running projects lose context across sessions and may require repeated prompting or remote model resources.'},
      role:{es:'Diseño de experimentos personales, configuración de modelos Ollama y exploración de Hermes, RAG y Codex.',en:'Personal experiments, Ollama model setup and exploration of Hermes, RAG and Codex.'},
      approach:{es:'Pruebas en hardware local con modelos ligeros y estrategias de recuperación de conocimiento. Sin afirmar aún resultados no medidos.',en:'Tests on local hardware with compact language models and knowledge retrieval approaches. No unsupported performance claims.'},
      outcome:{es:'Entorno de experimentación local configurado. Mediciones de latencia, precisión y ahorro de tokens aún pendientes.',en:'A local experimentation environment is configured. Latency, accuracy and token-cost benchmarks are pending.'},
      learnings:{es:'La evaluación de IA requiere medir calidad, privacidad, costo total y límites del hardware; no basta con conectar un modelo.',en:'AI evaluation requires measuring output quality, privacy, total cost and hardware limitations—not simply attaching a model.'},
      mediaIds:['ai-shot']
    }
  ],
  experience: [
    {id:'sommos', company:'SOMMOS', date:{es:'Jun 2022 – Oct 2026',en:'Jun 2022 – Oct 2026'}, position:{es:'Senior Software Developer Team Lead',en:'Senior Software Developer Team Lead'}, description:{es:'Liderazgo de desarrollo e integraciones fintech con clientes y equipos multidisciplinarios.',en:'Fintech development leadership and integrations across client-facing, cross-functional teams.'}, highlights:[{es:'Coordinación de un equipo de dos desarrolladores mediante seguimiento y code reviews.',en:'Led coordination of two developers through daily syncs and code reviews.'},{es:'Colaboración con PM, diseño y clientes B2B para mejorar flujos y recoger necesidades.',en:'Collaborated with PMs, designers and B2B clients to improve flows and identify needs.'}]},
    {id:'homengine',company:'HomEngine',date:{es:'Dic 2019 – Jun 2022',en:'Dec 2019 – Jun 2022'},position:{es:'Fundador y CEO',en:'Founder & CEO'},description:{es:'Estrategia, entrevistas, producto y comercialización de una plataforma de administración de condominios.',en:'Strategy, interviews, product definition and commercialization of a condominium management platform.'},highlights:[{es:'Entrevistas abiertas y cerradas, priorización y coordinación de UX/tecnología.',en:'User interviews, value-based prioritization and UX/technology coordination.'}]},
    {id:'eldeber',company:'El Deber',date:{es:'Jul 2021 – Feb 2022',en:'Jul 2021 – Feb 2022'},position:{es:'Software Development Engineer',en:'Software Development Engineer'},description:{es:'Desarrollo de soluciones digitales, UX y despliegues.',en:'Digital solutions development, UX and deployment.'},highlights:[]},
    {id:'puntocom',company:'PuntoCom SRL',date:{es:'Ene 2021 – Jul 2021',en:'Jan 2021 – Jul 2021'},position:{es:'Desarrollador full stack',en:'Full-stack Developer'},description:{es:'Aplicaciones empresariales e integraciones de sistemas.',en:'Enterprise application development and system integrations.'},highlights:[]}
  ],
  education: [
    {id:'umss',institution:'Universidad Mayor de San Simón',degree:{es:'Licenciatura en Ingeniería Informática',en:'Bachelor degree in Computer Engineering'},date:{es:'2010 – 2017',en:'2010 – 2017'}}
  ],
  skills: [
    {es:'Product Discovery',en:'Product Discovery'},
    {es:'Liderazgo técnico',en:'Engineering Leadership'},
    {es:'Fintech B2B',en:'B2B Fintech'},
    {es:'Agentes e IA local',en:'AI Agents & Local LLMs'}
  ],
  media: [
    {id:'homengine-shot',kind:'image',projectId:'homengine',url:'/assets/homengine-demo.svg',title:{es:'Interfaz de ejemplo',en:'Demo interface'},alt:{es:'Ilustración de ejemplo reemplazable, no captura real de HomEngine.',en:'Replaceable sample illustration, not a real HomEngine screenshot.'}},
    {id:'homengine-video',kind:'video',projectId:'homengine',url:'',title:{es:'Video de demo — pendiente',en:'Demo video — pending'},alt:{es:'Agrega un enlace de YouTube.',en:'Add a YouTube link.'}},
    {id:'fintech-shot',kind:'image',projectId:'fintech',url:'/assets/fintech-demo.svg',title:{es:'Mockup de muestra',en:'Sample mockup'},alt:{es:'Mockup ficticio de una app fintech.',en:'Fictional fintech app mockup.'}},
    {id:'ai-shot',kind:'image',projectId:'ai',url:'/assets/ai-demo.svg',title:{es:'Arquitectura conceptual',en:'Conceptual architecture'},alt:{es:'Gráfico de demostración de IA local.',en:'Demonstration graphic of local AI.'}}
  ],
  seo:{
    title:{es:'Producto, tecnología e IA aplicada | Portafolio profesional',en:'Product, Technology and Applied AI | Professional Portfolio'},
    description:{es:'Conoce proyectos, casos de estudio y experiencia en liderazgo técnico, gestión de producto, fintech B2B e inteligencia artificial aplicada.',en:'Explore product case studies, technical leadership, B2B fintech integration and applied AI projects.'},
    keywords:{es:'Product Owner, Technical Product Manager, Software Team Lead, Fintech, Bolivia, Product Discovery, IA aplicada',en:'Technical Product Manager, Product Owner, Software Team Lead, B2B Fintech, Bolivia, Applied AI'},
    socialImage:'/assets/og-default.png'
  }
};
