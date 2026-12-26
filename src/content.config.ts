import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// A leading underscore disables an entry without deleting it: rename the file back to publish it again.
const PUBLISHED_ENTRY_PATTERNS = ['*.md', '!_*.md'];

const tracks = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/tracks' }),
  schema: z.object({
    name: z.string(),
    shortName: z.string(),
    accentColor: z.enum(['blue', 'orange']),
    room: z.string(),
    description: z.string(),
    formats: z.array(z.string()).min(1),
    themes: z.array(z.string()).min(1),
  }),
});

const speakers = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/speakers' }),
  schema: z.object({
    name: z.string(),
    role: z.string(),
    company: z.string(),
    cardRole: z.string().optional(),
    cardCompany: z.string().optional(),
    eventRole: z.enum(['jury', 'animateur', 'animateur-podcast', 'finaliste', 'monsieur-loyal', 'madame-loyale', 'moderatrice-table-ronde']).optional(),
    bio: z.string(),
    profile: z.array(z.string()).min(2).optional(),
    genaiLegitimacy: z.string().optional(),
    careerHighlights: z
      .array(
        z.object({
          period: z.string(),
          title: z.string(),
          description: z.string(),
        }),
      )
      .min(2)
      .optional(),
    companies: z
      .array(
        z.object({
          name: z.string(),
          relationship: z.string(),
          description: z.string(),
          website: z.string().url(),
          logo: z.string().optional(),
        }),
      )
      .min(1)
      .optional(),
    photo: z.string().optional(),
    companyLogo: z.string().optional(),
    companyLogoAlt: z.string().optional(),
    /* Ton du dégradé posé sous le logo sur la photo : clair par défaut, sous
     * le logo d’origine en couleur ou en noir. Foncé pour un logo qui n’existe
     * qu’en blanc, ou posé sur une tuile pleine qui se fondrait dans le blanc. */
    companyLogoBackdrop: z.enum(['light', 'dark']).optional(),
    linkedin: z.string().url().optional(),
    website: z.string().url().optional(),
    x: z.string().url().optional(),
  }).superRefine((speaker, context) => {
    /* Tant que la bio n'est pas validée avec l'intervenant·e, la fiche omet les
     * trois blocs détaillés et la page affiche « biographie à venir ». Un bloc
     * isolé serait un oubli : c'est tout ou rien. */
    const detailedFields = ['profile', 'genaiLegitimacy', 'careerHighlights'] as const;
    const presentFields = detailedFields.filter((field) => speaker[field] !== undefined);
    if (presentFields.length > 0 && presentFields.length < detailedFields.length) {
      context.addIssue({
        code: 'custom',
        message: `profile, genaiLegitimacy et careerHighlights vont ensemble (présents : ${presentFields.join(', ')})`,
      });
    }
  }),
});

const sessions = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/sessions' }),
  schema: z.object({
    title: z.string(),
    /* Certains titres (Keynote d'ouverture, Podcast MACI...) sont des libellés
     * de format plutôt qu'une citation à froid : ce flag permet de désactiver
     * les guillemets posés par défaut autour du titre. */
    quoteTitle: z.boolean().default(true),
    subtitle: z.string().optional(),
    seoTitle: z.string().optional(),
    /* Résumé court pour la meta description et le JSON-LD : une description
     * longue (sections, listes, liens) reste le corps Markdown, mais son
     * aplatissement ne doit pas servir d'extrait. Absent, le corps est aplati. */
    seoDescription: z.string().optional(),
    track: z.enum(['decideurs', 'tech', 'commun']),
    startTime: z.string(),
    durationMinutes: z.number(),
    room: z.string(),
    speakerSlugs: z.array(z.string()),
    /* Invités affichés sur la fiche de la session sans être rattachés à leur
     * page intervenant : le podcast enregistré en public reçoit des invités
     * qui ont déjà leur propre session, et leur page ne doit pas lister le
     * podcast. Les autres sessions laissent ce champ vide. */
    guestSlugs: z.array(z.string()).default([]),
    /* Session de secours, prête à remplacer un désistement : sa page existe
     * (URL directe, noindex) mais aucune liste, API ni index ne la mentionne,
     * pas plus que les intervenants qui n'ont qu'elle. Voir src/lib/listing.ts. */
    unlisted: z.boolean().default(false),
    presentedBy: z
      .object({
        name: z.string(),
        website: z.string().url(),
        logo: z.string().optional(),
      })
      .optional(),
    format: z.enum(['keynote', 'talk', 'table-ronde', 'atelier', 'concours', 'podcast']),
    /* YouTube video of the talk, set once the recording is published. Shown on
     * the session page and in the talk covers under the home aftermovie. */
    recordingUrl: z.string().url().optional(),
    themes: z.array(z.string()).optional(),
    illustration: z
      .object({
        alt: z.string(),
        src: z.string().optional(),
        variant: z.enum(['governance', 'transformation', 'rag', 'agents', 'evaluation', 'sovereignty', 'opening', 'closing', 'podcast']),
        fit: z.enum(['cover', 'contain']).optional(),
      })
      .optional(),
  }),
});

const team = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/team' }),
  schema: z.object({
    name: z.string(),
    /* Le rôle porté sur l'événement, tel qu'il est annoncé aux partenaires. */
    role: z.string(),
    /* La fonction du quotidien, qui dit d'où vient la personne. */
    background: z.string(),
    photo: z.string(),
    photoWidth: z.number().int().positive(),
    photoHeight: z.number().int().positive(),
    linkedin: z.string().url().optional(),
    order: z.number().int().positive(),
  }),
});

const partners = defineCollection({
  loader: glob({ pattern: PUBLISHED_ENTRY_PATTERNS, base: './src/content/partners' }),
  schema: z.object({
    name: z.string(),
    tier: z.enum(['silver', 'gold', 'platinum']),
    website: z.string().url(),
    logo: z.string(),
    logoWidth: z.number().int().positive(),
    logoHeight: z.number().int().positive(),
    monochromeLogo: z.string().optional(),
    monochromeLogoWidth: z.number().int().positive().optional(),
    monochromeLogoHeight: z.number().int().positive().optional(),
    // Optical correction for the partner wall: below 1 for dense marks, above 1 for light ones.
    logoOpticalScale: z.number().positive().optional(),
    featuredPartner: z.boolean().optional(),
    order: z.number().int().positive(),
    description: z.string().optional(),
  }),
});

/* Version anglaise : un fichier src/content/<collection>/en/<slug>.md par
 * entrée, de même slug que l'entrée française. Il ne porte que les champs
 * traduisibles (et le corps Markdown quand l'entrée française en a un) ;
 * lib/localized-content.ts les fusionne sur l'entrée française. */
const translationLoader = (collection: string) =>
  glob({ pattern: PUBLISHED_ENTRY_PATTERNS, base: `./src/content/${collection}/en` });

const tracksEn = defineCollection({
  loader: translationLoader('tracks'),
  schema: z.object({
    name: z.string(),
    shortName: z.string(),
    room: z.string(),
    description: z.string(),
    formats: z.array(z.string()).min(1),
    themes: z.array(z.string()).min(1),
  }),
});

const speakersEn = defineCollection({
  loader: translationLoader('speakers'),
  schema: z.object({
    role: z.string(),
    cardRole: z.string().optional(),
    cardCompany: z.string().optional(),
    bio: z.string(),
    profile: z.array(z.string()).min(2).optional(),
    genaiLegitimacy: z.string().optional(),
    careerHighlights: z
      .array(
        z.object({
          period: z.string(),
          title: z.string(),
          description: z.string(),
        }),
      )
      .min(2)
      .optional(),
    /* Même ordre que les companies de l'entrée française : la fusion se
     * fait par position et garde website et logo du français. `name` ne se
     * renseigne que si le nom contient du français (« VideoLAN et VLC »). */
    companies: z
      .array(
        z.object({
          name: z.string().optional(),
          relationship: z.string(),
          description: z.string(),
        }),
      )
      .optional(),
    companyLogoAlt: z.string().optional(),
  }),
});

const sessionsEn = defineCollection({
  loader: translationLoader('sessions'),
  schema: z.object({
    title: z.string(),
    subtitle: z.string().optional(),
    seoTitle: z.string().optional(),
    seoDescription: z.string().optional(),
    themes: z.array(z.string()).optional(),
    illustration: z.object({ alt: z.string() }).optional(),
  }),
});

const teamEn = defineCollection({
  loader: translationLoader('team'),
  schema: z.object({
    role: z.string(),
    background: z.string(),
  }),
});

const partnersEn = defineCollection({
  loader: translationLoader('partners'),
  schema: z.object({
    description: z.string().optional(),
  }),
});

export const collections = {
  tracks,
  speakers,
  sessions,
  partners,
  team,
  tracksEn,
  speakersEn,
  sessionsEn,
  partnersEn,
  teamEn,
};
