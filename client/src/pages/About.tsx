import { cmsText } from "@/components/editorial/CmsText";
// «Nuestra firma» (/about) con el diseño de la demo v3 aprobada (5-11-2026): cabecera con la luna sobre la
// sierra, el texto de la firma con sus cifras, el tríptico solo «como un cuadro colgado», «Cómo trabajamos»,
// el lema de la prioridad, las láminas 1/7 (carnero) y 2/7 (turbina → avión), la oficina y la siguiente página.
// Los textos que el sitio ya tenía en diez idiomas (historia, principios, cifras) siguen aquí y en el CMS
// ("about"); los nuevos de la demo están en español e inglés en v3/firma/textos.ts.
import { useQuery } from "@tanstack/react-query";
import i18n from "@/i18n";
import { useCmsMedia } from "@/lib/cmsMedia";
import { useCmsContent } from "@/hooks/useCmsContent";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import { useLanguage } from "@/contexts/LanguageContext";
import { chrome26 } from "@/components/home26/chrome26";
import { useSiteNavigation } from "@/components/home26/useSiteNavigation";
import { keepFirmName } from "@/lib/firmName";
import { useOfficeLabel } from "@/lib/officeLabel";
import { practiceName, usePracticeNames } from "@/lib/practiceNames";
import type { LanguageCode, PracticeGroup } from "@shared/schema";
import { V3Main, V3NextPage, V3PageHeader, useV3Lang } from "@/v3/shared";
import { FirmaRaiz, FirmaTexto, Oficina, Prioridad, Principios, SiempreAdelante } from "@/v3/firma/Firma";
import type { FirmaTextos } from "@/v3/firma/textos";
import { home26 } from "@/components/home26/content";
import { v3Asset } from "@/v3/asset";
import { useV3Content } from "@/v3/useV3Content";
import { about as aboutDefaults } from "@shared/cms-defaults.json";
import { linksDefaults } from "@/lib/cmsLightDefaults";
import { layoutDefaults } from "@/lib/cmsLightDefaults";
import { blockVisible, pageVisibility } from "@/lib/pageVisibility";

// Cifras de /about (las mismas del Inicio, about.stats): junta del 13-11-2026, "16+" años en el
// mercado y "120+" ciudades con presencia. Fuera el conteo de
// integrantes, el número de prácticas y "1 oficina".
const citiesLabel: Record<LanguageCode, string> = {
  es: "Ciudades en nuestra red de alianzas",
  en: "Cities in our alliance network",
  de: "Städte mit Präsenz",
  zh: "覆盖城市",
  ko: "진출 도시",
  ja: "展開都市",
  ar: "مدينة نتواجد فيها",
  ru: "Городов присутствия",
  fr: "Villes de présence",
  it: "Città con presenza",
};

// Texto alternativo de la foto de la recepción: el mismo de /offices en cada idioma
const receptionAlt: Record<LanguageCode, string> = {
  es: "Recepción de la oficina de Santos & Saucedo",
  en: "Reception at the Santos & Saucedo office",
  de: "Empfang der Kanzlei Santos & Saucedo",
  zh: "Santos & Saucedo办公室的前台",
  ko: "Santos & Saucedo 사무실의 리셉션",
  ja: "Santos & Saucedoのオフィスの受付",
  ar: "الاستقبال في مكتب Santos & Saucedo",
  ru: "Приёмная офиса Santos & Saucedo",
  fr: "Accueil du bureau de Santos & Saucedo",
  it: "Accoglienza della sede di Santos & Saucedo",
};

export default function About() {
  const media = useCmsMedia();
  const { photos } = media;
  const officeNameFor = useOfficeLabel();
  const { language } = useLanguage();
  const layout = useCmsContent("layout", layoutDefaults);
  const visibility = pageVisibility(layout, "about");
  const links = useCmsContent("links", linksDefaults);
  const { locale: v3 } = useV3Content();
  const aboutHero = v3.media?.about?.hero || v3Asset("/v3/c-cerro-luna.webp");

  const content: Record<LanguageCode, {
    title: string;
    subtitle: string;
    historyText1: string;
    historyText2: string;
    valuesTitle: string;
    /** "Cómo trabajamos" de la redacción aprobada (Nuestra firma): cuatro principios */
    values: { title: string; text: string }[];
    stats: { value: string; label: string }[];
  }> = {
  "en": {
    "title": "The firm",
    "subtitle": "A partner-led firm with national reach.",
    "historyText1": "Santos & Saucedo is a law firm specializing in employment law for businesses. Its team brings more than 40 years of experience advising national and international companies.",
    "historyText2": "The firm advises on risk prevention, employment relations and dispute resolution. Its practice also integrates the corporate and immigration aspects of its clients’ operations.",
    "valuesTitle": "How we work",
    "values": [
      {
        "title": "Prevention",
        "text": "We review before the authorities do. A timely audit costs less than a lawsuit and often makes one unnecessary."
      },
      {
        "title": "Accountability",
        "text": "Every matter is handled by a partner who knows the client and answers for the work from start to finish."
      },
      {
        "title": "Candor",
        "text": "We say what we see, even when it is not what is expected. Sometimes the best advice is not to litigate."
      },
      {
        "title": "Consistency",
        "text": "The same judgment across all of a client’s workplaces, in any city in the country."
      }
    ],
    "stats": [
      {
        "value": "16+",
        "label": "Years in the market"
      },
      {
        "value": "120+",
        "label": "Cities where we are present"
      }
    ]
  },
  "es": {
    "title": "Nuestra firma",
    "subtitle": "Una firma de socios con alcance nacional.",
    "historyText1": "Santos & Saucedo es una firma especializada en derecho laboral para empresas. Su equipo reúne más de 40 años de experiencia en la asesoría a compañías nacionales e internacionales.",
    "historyText2": "La firma asesora en prevención de riesgos, relaciones de trabajo y solución de controversias. Su práctica también integra los aspectos corporativos y migratorios que intervienen en la operación de sus clientes.",
    "valuesTitle": "Cómo trabajamos",
    "values": [
      {
        "title": "Prevención",
        "text": "Revisamos antes de que lo haga la autoridad. Una auditoría a tiempo cuesta menos que un juicio y con frecuencia lo hace innecesario."
      },
      {
        "title": "Responsabilidad",
        "text": "Cada asunto lo atiende un socio que conoce al cliente y responde por el trabajo de principio a fin."
      },
      {
        "title": "Franqueza",
        "text": "Decimos lo que vemos, aunque no sea lo que se espera. A veces el mejor consejo es no litigar."
      },
      {
        "title": "Consistencia",
        "text": "El mismo criterio en todos los centros de trabajo de un cliente, en cualquier ciudad del país."
      }
    ],
    "stats": [
      {
        "value": "16+",
        "label": "Años en el mercado"
      },
      {
        "value": "120+",
        "label": "Ciudades con presencia"
      }
    ]
  },
  "de": {
    "title": "Über die Kanzlei",
    "subtitle": "Eine partnergeführte Kanzlei mit landesweiter Reichweite.",
    "historyText1": "Santos & Saucedo ist eine auf Arbeitsrecht für Unternehmen spezialisierte Kanzlei. Ihr Team vereint mehr als 40 Jahre Erfahrung in der Beratung nationaler und internationaler Unternehmen.",
    "historyText2": "Die Kanzlei berät in den Bereichen Risikoprävention, Arbeitsbeziehungen und Streitbeilegung. Ihre Praxis umfasst zudem die gesellschafts- und migrationsrechtlichen Aspekte der Geschäftstätigkeit ihrer Mandanten.",
    "valuesTitle": "Wie wir arbeiten",
    "values": [
      {
        "title": "Prävention",
        "text": "Wir prüfen, bevor es die Behörde tut. Ein rechtzeitiges Audit kostet weniger als ein Prozess und macht ihn oft überflüssig."
      },
      {
        "title": "Verantwortung",
        "text": "Jedes Mandat betreut ein Partner, der den Mandanten kennt und von Anfang bis Ende für die Arbeit einsteht."
      },
      {
        "title": "Offenheit",
        "text": "Wir sagen, was wir sehen, auch wenn es nicht das ist, was man erwartet. Manchmal ist der beste Rat, keinen Prozess zu führen."
      },
      {
        "title": "Beständigkeit",
        "text": "Derselbe Maßstab an allen Arbeitsstätten eines Mandanten, in jeder Stadt des Landes."
      }
    ],
    "stats": [
      {
        "value": "16+",
        "label": "Jahre Erfahrung"
      },
      {
        "value": "120+",
        "label": "Städte in unserem Allianznetzwerk"
      }
    ]
  },
  "zh": {
    "title": "关于律所",
    "subtitle": "一家由合伙人主导、业务覆盖全国的律所。",
    "historyText1": "Santos & Saucedo 是一家专注于企业劳动法的律师事务所。其团队在为国内外企业提供咨询方面累计拥有超过40年的经验。",
    "historyText2": "本所就风险预防、劳动关系和争议解决提供咨询，并将客户运营中涉及的公司法和移民事务纳入其业务之中。",
    "valuesTitle": "我们的工作方式",
    "values": [
      {
        "title": "预防",
        "text": "我们赶在主管机关之前进行审查。及时的审计比诉讼成本更低，而且往往使诉讼不再必要。"
      },
      {
        "title": "责任",
        "text": "每一项事务都由一位了解客户的合伙人亲自负责，自始至终对工作承担责任。"
      },
      {
        "title": "坦诚",
        "text": "我们直言所见，即使那并非对方所期待的。有时，最好的建议是不打官司。"
      },
      {
        "title": "一致",
        "text": "客户在全国任何城市的每一个工作场所，都适用同一标准。"
      }
    ],
    "stats": [
      {
        "value": "16+",
        "label": "年经验"
      },
      {
        "value": "120+",
        "label": "合作网络覆盖城市"
      }
    ]
  },
  "ko": {
    "title": "회사 소개",
    "subtitle": "파트너가 이끄는, 전국적 네트워크를 갖춘 로펌",
    "historyText1": "Santos & Saucedo는 기업 노동법을 전문으로 하는 로펌입니다. 소속 팀은 국내외 기업 자문 분야에서 합산 40년 이상의 경험을 보유하고 있습니다.",
    "historyText2": "법인은 위험 예방, 노사 관계 및 분쟁 해결에 관해 자문합니다. 또한 고객의 사업 운영에 관련된 회사법 및 이민 측면도 함께 다룹니다.",
    "valuesTitle": "일하는 방식",
    "values": [
      {
        "title": "예방",
        "text": "당국보다 먼저 검토합니다. 적시에 실시한 감사는 소송보다 비용이 적게 들고, 소송 자체를 불필요하게 만드는 경우가 많습니다."
      },
      {
        "title": "책임",
        "text": "모든 사안은 고객을 잘 아는 파트너가 맡아 처음부터 끝까지 책임집니다."
      },
      {
        "title": "솔직함",
        "text": "기대와 다르더라도 보이는 그대로 말씀드립니다. 때로는 소송하지 않는 것이 최선의 조언입니다."
      },
      {
        "title": "일관성",
        "text": "전국 어느 도시에서든 고객의 모든 사업장에 같은 기준을 적용합니다."
      }
    ],
    "stats": [
      {
        "value": "16+",
        "label": "년의 경험"
      },
      {
        "value": "120+",
        "label": "제휴 네트워크 도시"
      }
    ]
  },
  "ja": {
    "title": "事務所について",
    "subtitle": "パートナーが主導し、全国で業務を展開する法律事務所。",
    "historyText1": "Santos & Saucedoは、企業向け労働法を専門とする法律事務所です。そのチームは、国内外の企業への助言において通算40年以上の経験を有しています。",
    "historyText2": "当事務所は、リスク予防、労使関係、紛争解決について助言を行っています。また、クライアントの事業に関わる会社法および出入国関連の側面もあわせて取り扱っています。",
    "valuesTitle": "私たちの仕事の進め方",
    "values": [
      {
        "title": "予防",
        "text": "当局より先に確認します。適時の監査は訴訟よりも費用がかからず、多くの場合、訴訟そのものを不要にします。"
      },
      {
        "title": "責任",
        "text": "各案件は、クライアントをよく知るパートナーが担当し、最初から最後まで責任を持ちます。"
      },
      {
        "title": "率直さ",
        "text": "期待されている答えでなくても、見えたことをそのままお伝えします。訴訟をしないことが最善の助言である場合もあります。"
      },
      {
        "title": "一貫性",
        "text": "国内のどの都市にあっても、クライアントのすべての事業所で同じ基準を適用します。"
      }
    ],
    "stats": [
      {
        "value": "16+",
        "label": "年の経験"
      },
      {
        "value": "120+",
        "label": "提携ネットワークの都市"
      }
    ]
  },
  "ar": {
    "title": "عن الشركة",
    "subtitle": "مكتب يقوده الشركاء ويمتد نشاطه على مستوى البلاد.",
    "historyText1": "Santos & Saucedo مكتب محاماة متخصص في قانون العمل للشركات. ويجمع فريقه أكثر من 40 عامًا من الخبرة في تقديم المشورة للشركات المحلية والدولية.",
    "historyText2": "يقدم المكتب المشورة في الوقاية من المخاطر وعلاقات العمل وتسوية النزاعات. كما تشمل ممارسته الجوانب المؤسسية والمتعلقة بالهجرة التي تتصل بعمليات عملائه.",
    "valuesTitle": "كيف نعمل",
    "values": [
      {
        "title": "الوقاية",
        "text": "نراجع قبل أن تفعل السلطات ذلك. فالتدقيق في الوقت المناسب أقل كلفة من الدعوى القضائية، وكثيرًا ما يجعلها غير ضرورية."
      },
      {
        "title": "المسؤولية",
        "text": "يتولى كل قضية شريك يعرف العميل ويتحمل مسؤولية العمل من بدايته إلى نهايته."
      },
      {
        "title": "الصراحة",
        "text": "نقول ما نراه، حتى وإن لم يكن ما يُنتظر. وأحيانًا تكون أفضل نصيحة هي عدم اللجوء إلى التقاضي."
      },
      {
        "title": "الاتساق",
        "text": "المعيار نفسه في جميع مراكز عمل العميل، في أي مدينة من مدن البلاد."
      }
    ],
    "stats": [
      {
        "value": "16+",
        "label": "سنوات من الخبرة"
      },
      {
        "value": "120+",
        "label": "مدينة في شبكة تحالفاتنا"
      }
    ]
  },
  "ru": {
    "title": "О фирме",
    "subtitle": "Партнёрская фирма с общенациональным охватом.",
    "historyText1": "Santos & Saucedo — фирма, специализирующаяся на трудовом праве для бизнеса. Её команда объединяет более 40 лет опыта консультирования национальных и международных компаний.",
    "historyText2": "Фирма консультирует по вопросам предотвращения рисков, трудовых отношений и разрешения споров. Её практика также охватывает корпоративные и миграционные аспекты деятельности клиентов.",
    "valuesTitle": "Как мы работаем",
    "values": [
      {
        "title": "Профилактика",
        "text": "Мы проводим проверку раньше, чем это сделают органы власти. Своевременный аудит обходится дешевле судебного разбирательства и часто делает его ненужным."
      },
      {
        "title": "Ответственность",
        "text": "Каждое дело ведёт партнёр, который знает клиента и отвечает за работу от начала до конца."
      },
      {
        "title": "Прямота",
        "text": "Мы говорим то, что видим, даже если этого не ждут. Иногда лучший совет — не судиться."
      },
      {
        "title": "Последовательность",
        "text": "Единый подход на всех предприятиях клиента, в любом городе страны."
      }
    ],
    "stats": [
      {
        "value": "16+",
        "label": "Лет опыта"
      },
      {
        "value": "120+",
        "label": "Городов в нашей партнёрской сети"
      }
    ]
  },
  "fr": {
    "title": "Le cabinet",
    "subtitle": "Un cabinet dirigé par ses associés, à portée nationale.",
    "historyText1": "Santos & Saucedo est un cabinet spécialisé en droit du travail pour les entreprises. Son équipe réunit plus de 40 ans d’expérience dans le conseil aux entreprises nationales et internationales.",
    "historyText2": "Le cabinet intervient en prévention des risques, relations de travail et règlement des différends. Sa pratique intègre également les aspects sociétaires et migratoires liés à l’activité de ses clients.",
    "valuesTitle": "Notre façon de travailler",
    "values": [
      {
        "title": "Prévention",
        "text": "Nous examinons avant que l’autorité ne le fasse. Un audit réalisé à temps coûte moins cher qu’un procès et le rend souvent inutile."
      },
      {
        "title": "Responsabilité",
        "text": "Chaque dossier est suivi par un associé qui connaît le client et répond du travail du début à la fin."
      },
      {
        "title": "Franchise",
        "text": "Nous disons ce que nous voyons, même si ce n’est pas ce que l’on attend. Parfois, le meilleur conseil est de ne pas aller en justice."
      },
      {
        "title": "Cohérence",
        "text": "Le même critère dans tous les établissements d’un client, dans toutes les villes du pays."
      }
    ],
    "stats": [
      {
        "value": "16+",
        "label": "Années d'expérience"
      },
      {
        "value": "120+",
        "label": "Villes de notre réseau d’alliances"
      }
    ]
  },
  "it": {
    "title": "Chi siamo",
    "subtitle": "Uno studio guidato dai soci, con portata nazionale.",
    "historyText1": "Santos & Saucedo è uno studio specializzato in diritto del lavoro per le imprese. Il suo team riunisce oltre 40 anni di esperienza nella consulenza a società nazionali e internazionali.",
    "historyText2": "Lo studio assiste in materia di prevenzione dei rischi, rapporti di lavoro e risoluzione delle controversie. La sua attività integra inoltre gli aspetti societari e migratori che interessano l’operatività dei clienti.",
    "valuesTitle": "Come lavoriamo",
    "values": [
      {
        "title": "Prevenzione",
        "text": "Verifichiamo prima che lo faccia l’autorità. Un audit tempestivo costa meno di una causa e spesso la rende superflua."
      },
      {
        "title": "Responsabilità",
        "text": "Ogni pratica è seguita da un socio che conosce il cliente e risponde del lavoro dall’inizio alla fine."
      },
      {
        "title": "Franchezza",
        "text": "Diciamo ciò che vediamo, anche quando non è ciò che ci si aspetta. A volte il miglior consiglio è non fare causa."
      },
      {
        "title": "Coerenza",
        "text": "Lo stesso criterio in tutte le sedi di lavoro di un cliente, in qualsiasi città del Paese."
      }
    ],
    "stats": [
      {
        "value": "16+",
        "label": "Anni di esperienza"
      },
      {
        "value": "120+",
        "label": "Città della nostra rete di alleanze"
      }
    ]
  }
};


  const editableContent = useCmsContent("about", content);
  const editablePageContent = useCmsContent("about", aboutDefaults);
  const baseT = editableContent[language] || editableContent.en;
  const pageT = editablePageContent[language] || editablePageContent.en;
  const cmsChrome = useCmsContent("chrome", chrome26);
  const nav = cmsChrome[language].nav;
  const navigation = useSiteNavigation(language, cmsChrome[language]);
  const t = { ...baseT, title: baseT.title || nav[0].label };
  const { lang, attrs } = useV3Lang();
  const sourceT = v3.firma as unknown as FirmaTextos;
  const T = {
    ...sourceT,
    cabAlt: String((pageT as any).heroImageAlt ?? sourceT.cabAlt),
    lead: String((pageT as any).heroLead ?? sourceT.lead),
    cabP: String((pageT as any).heroParagraph ?? sourceT.cabP),
    cuadroAlt: String((pageT as any).boardImageAlt ?? sourceT.cuadroAlt),
    cuadroCap: String((pageT as any).boardCaption ?? sourceT.cuadroCap),
    cuadroTexto: String((pageT as any).boardText ?? sourceT.cuadroTexto),
    lema: ((pageT as any).priority || sourceT.lema) as FirmaTextos["lema"],
    notas: ((pageT as any).priorityNotes || sourceT.notas) as FirmaTextos["notas"],
    carnero: ((pageT as any).bighorn || sourceT.carnero) as FirmaTextos["carnero"],
    reaccion: ((pageT as any).response || sourceT.reaccion) as FirmaTextos["reaccion"],
    siguiente: String((pageT as any).nextLabel ?? sourceT.siguiente),
    siguienteLabel: String((pageT as any).nextLabelAria ?? sourceT.siguienteLabel),
  } as FirmaTextos;
  // La fachada: pie y texto alternativo de la antigua «La firma» de la portada (CMS home.firma)
  const homeContent = useCmsContent("home", home26);
  const fachada = (homeContent[language] ?? homeContent[lang]).firma;

  // Siguiente página: la primera práctica, con el nombre que da el sitio (base de datos y CMS)
  const { data: groups = [] } = useQuery<PracticeGroup[]>({ queryKey: ["/api/practice-groups"] });
  const { name: cmsPracticeName } = usePracticeNames();
  const first = [...groups].filter((g) => g.published !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0))[0];
  const firstSlug = first?.slug ?? "";
  const firstName = first
    ? language === "es" ? first.nameEs || first.name
      : language === "en" ? first.name
        : cmsPracticeName(first.slug, language) ?? practiceName(first.slug, language) ?? first.name
    : "";
  const nextLabel = T.siguiente;

  if (!visibility.enabled) return <div data-testid="page-hidden" aria-hidden="true" />;

  // Textos alternativos de la galería de la oficina (CMS); en otros idiomas, el inglés con su lang
  const altOficina = (photo: string, respaldo = media.brand.name) => {
    const item = media.officeGallery.find((g) => g.photo === photo);
    return (lang === "es" ? item?.altEs : item?.alt) ?? respaldo;
  };
  const srcSet = (p: { url: string; smallUrl?: string }, small = 768, big = 1536) =>
    p.smallUrl && p.smallUrl !== p.url ? `${p.smallUrl} ${small}w, ${p.url} ${big}w` : undefined;

  return (
    <div className="ss26 min-h-[100dvh]" data-testid="page-about">
      <SEOHead page="about" language={language} />
      <Header />

      <V3Main vista="firma">
        <FirmaRaiz>
          {blockVisible(layout, "about", "hero") && <V3PageHeader
            id="cab-firma-h"
            img={aboutHero}
            alt={T.cabAlt}
            imgAttrs={attrs}
            width={2400}
            height={1600}
            position="50% 62%"
            title={t.title}
            lead={<span className="nf-in" {...attrs}>{cmsText(keepFirmName(T.lead))}</span>}
          >
            <p {...attrs}>{cmsText(T.cabP)}</p>
          </V3PageHeader>}

          {(blockVisible(layout, "about", "historia") || blockVisible(layout, "about", "cifras")) && <FirmaTexto
            titulo={t.subtitle}
            parrafos={[keepFirmName(t.historyText1), t.historyText2]}
            cifras={t.stats}
            cuadro={{ src: photos.arteColor.url, srcSet: srcSet(photos.arteColor), alt: T.cuadroAlt }}
            attrs={attrs}
            t={T}
            showHistory={blockVisible(layout, "about", "historia")}
            showStats={blockVisible(layout, "about", "cifras")}
          />}

          {blockVisible(layout, "about", "valores") && <Principios titulo={t.valuesTitle} valores={t.values} />}

          {blockVisible(layout, "about", "prioridad") && <Prioridad t={T} attrs={attrs} />}

          {/* La filosofía de la firma, «Siempre hacia adelante», con la foto de la Huasteca en lugar de la
              lámina del borrego (junta del 13-11-2026). El avión (2/7) va en la página de Prácticas. */}
          {blockVisible(layout, "about", "laminaSiempreAdelante") && <SiempreAdelante t={T} attrs={attrs} lang={lang} image={(pageT as any).forwardImage} imageAlt={(pageT as any).forwardImageAlt} />}

          {blockVisible(layout, "about", "oficina") && <Oficina
            titulo={officeNameFor(language)}
            href={links.office}
            lead={fachada.caption}
            leadAttrs={attrs}
            fotos={{
              fachada: { src: photos.fachada.url, srcSet: srcSet(photos.fachada, 768, 1159), alt: fachada.alt, attrs, w: 1159, h: 900 },
              biblioteca: { src: photos.biblioteca.url, srcSet: srcSet(photos.biblioteca), alt: altOficina("biblioteca"), attrs, w: 1536, h: 1024 },
              detalle: { src: photos.detalle.url, srcSet: srcSet(photos.detalle), alt: altOficina("detalle"), attrs, w: 1536, h: 1024 },
              privada: { src: photos.oficinaPrivada.url, srcSet: srcSet(photos.oficinaPrivada), alt: altOficina("oficinaPrivada"), attrs, w: 1536, h: 1024 },
              recepcion: {
                src: photos.recepcionBanda.url,
                srcSet: srcSet(photos.recepcionBanda, 761, 1522),
                alt: keepFirmName((pageT as any).receptionImageAlt ?? receptionAlt[language] ?? receptionAlt.en),
                w: 1522,
                h: 694,
              },
            }}
          />}

          {/* El final de la demo (la siguiente parte de la historia) con los enlaces que la página ya tenía */}
          {navigation.isPublicHref("/practice-groups") && <div data-testid="nav-about-related">
            {/* Sigue Prácticas, donde está la lámina 2/7 (el avión); la primera práctica, entre los enlaces */}
            <V3NextPage
              href={links.practices}
              title={navigation.labelFor("/practice-groups", nav[1].label)}
              label={nextLabel}
              ariaLabel={T.siguienteLabel}
              practices={[
                { href: "/team", label: navigation.labelFor("/team", nav[2].label) },
                ...(first ? [{ href: `/practice-groups/${firstSlug}`, label: firstName }] : []),
                { href: "/news", label: navigation.labelFor("/news", nav[3].label) },
                { href: "/offices", label: officeNameFor(language) },
              ].filter(link => navigation.isPublicHref(link.href))}
            />
          </div>}
        </FirmaRaiz>
      </V3Main>

      <Footer />
    </div>
  );
}
