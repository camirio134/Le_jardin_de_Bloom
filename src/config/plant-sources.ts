/** Sources du catalogue de plantes, reprises de BotaBase (tools/referentiels/sources.json). */
export const PLANT_SOURCES: Array<{ topic: string; sources: Array<{ publisher: string; title: string; url: string }> }> = [
  {
    topic: "Noms, origine et répartition",
    sources: [
      {
        publisher: "Royal Botanic Gardens, Kew",
        title: "World Checklist of Vascular Plants (WCVP), version 16",
        url: "https://doi.org/10.34885/nswv-8994",
      },
      {
        publisher: "Global Biodiversity Information Facility",
        title: "GBIF Backbone Taxonomy, noms vernaculaires (dont TAXREF)",
        url: "https://www.gbif.org/",
      },
    ],
  },
  {
    topic: "Culture et aspect",
    sources: [
      {
        publisher: "NC State Extension",
        title: "North Carolina Extension Gardener Plant Toolbox",
        url: "https://plants.ces.ncsu.edu/",
      },
      {
        publisher: "Royal Horticultural Society",
        title: "RHS, fiches Find a plant",
        url: "https://www.rhs.org.uk/plants",
      },
      {
        publisher: "Info Flora, publié par Plazi sur GBIF",
        title: "Info Flora Schweiz et Flora Helvetica (traits et indices écologiques de Landolt)",
        url: "https://www.gbif.org/",
      },
      {
        publisher: "GBIF",
        title: "Flores et traitements publiés, réunis par Plazi et GBIF",
        url: "https://www.gbif.org/",
      },
      {
        publisher: "iNaturalist",
        title: "Observations annotées « en fleurs » ou « en fruits », comptées par mois",
        url: "https://www.inaturalist.org/",
      },
      {
        publisher: "Union européenne, tableau publié par l'OEPP",
        title: "Liste des espèces exotiques envahissantes préoccupantes pour l'Union (mise à jour par le règlement 2025/1422)",
        url: "https://gd.eppo.int/reporting/article-8241",
      },
      {
        publisher: "Dengler et al., 2023 (Zenodo, CC BY 4.0)",
        title: "EIVE : indices écologiques européens (lumière, humidité, pH)",
        url: "https://doi.org/10.5281/zenodo.7534792",
      },
      {
        publisher: "United States Department of Agriculture",
        title: "USDA PLANTS : caractéristiques des plantes",
        url: "https://plants.usda.gov/",
      },
      {
        publisher: "iNaturalist",
        title: "Maladies et parasites observés par plante hôte, espèces souvent confondues entre elles",
        url: "https://www.inaturalist.org/",
      },
    ],
  },
  {
    topic: "Toxicité et parties comestibles",
    sources: [
      {
        publisher: "République française (copie CNPMAI)",
        title: "Arrêté du 4 septembre 2020 relatif à l'information préalable sur les végétaux susceptibles de porter atteinte à la santé humaine",
        url: "https://www.cnpmai.net/download/6316",
      },
      {
        publisher: "Royal Horticultural Society",
        title: "Potentially harmful garden plants (liste HTA)",
        url: "https://www.rhs.org.uk/prevention-protection/potentially-harmful-garden-plants",
      },
      {
        publisher: "University of California Agriculture and Natural Resources",
        title: "Safe and Poisonous Garden Plants et Poisonous Plants (publication 8560)",
        url: "https://ccfruitandnuts.ucanr.edu/sites/default/files/2022-02/363609.pdf",
      },
      {
        publisher: "National Poisons Information Centre of Ireland",
        title: "Low Toxicity Plants for the Garden",
        url: "https://poisons.ie/?p=637",
      },
      {
        publisher: "Centre antipoison du Québec",
        title: "Plantes toxiques et non toxiques",
        url: "https://www.ciusss-capitalenationale.gouv.qc.ca/antipoison/sites/d8/files/Microsites/CAPQ/dep-capq-plantes-toxiques-fra_web.pdf",
      },
      {
        publisher: "UC Davis Medical Center",
        title: "Plant Toxicity, liste du centre antipoison de l'UC Davis Medical Center, reproduite par un tiers",
        url: "https://pesches.com/blogs/news/plant-toxicity",
      },
      {
        publisher: "MyHealth.Alberta.ca",
        title: "Common Toxic and Nontoxic plants",
        url: "https://myhealth.alberta.ca/alberta/Pages/non-toxic-and-toxic-plants-in-alberta.aspx",
      },
      {
        publisher: "University of Nebraska-Lincoln Extension",
        title: "Toxicity of Common Houseplants",
        url: "https://lancaster.unl.edu/hort/factsheets/031_ToxicityHouseplants.PDF",
      },
      {
        publisher: "Centre antipoison de Lille",
        title: "Redoul (Coriaria myrtifolia)",
        url: "https://www.cap.chu-lille.fr/2021/01/22/redoul",
      },
      {
        publisher: "Hospital Authority, Hong Kong",
        title: "Atlas of Poisonous Plants: Cerbera manghas",
        url: "https://www3.ha.org.hk/toxicplant/en/cerbera_manghas.html",
      },
      {
        publisher: "PubMed Central",
        title: "Article médical sur les antitoxines contre les intoxications par les plantes",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC1950598",
      },
      {
        publisher: "ASPCA Animal Poison Control",
        title: "Toxic and Non-Toxic Plants: Dogs",
        url: "https://www.aspca.org/pet-care/animal-poison-control/dogs-plant-list",
      },
      {
        publisher: "ASPCA Animal Poison Control",
        title: "Toxic and Non-Toxic Plants: Cats",
        url: "https://www.aspca.org/pet-care/animal-poison-control/cats-plant-list",
      },
      {
        publisher: "ASPCA Animal Poison Control",
        title: "Toxic and Non-Toxic Plants: Horses",
        url: "https://www.aspca.org/pet-care/animal-poison-control/horse-plant-list",
      },
      {
        publisher: "ASPCA",
        title: "People Foods to Avoid Feeding Your Pets",
        url: "https://www.aspca.org/pet-care/aspca-poison-control/people-foods-avoid-feeding-your-pets",
      },
      {
        publisher: "Merck Veterinary Manual",
        title: "Plants Poisonous to Animals ; Food Hazards",
        url: "https://www.merckvetmanual.com/special-pet-topics/poisoning/plants-poisonous-to-animals",
      },
      {
        publisher: "Commission européenne (copie legislation.gov.uk)",
        title: "Règlement (UE) 2018/62, annexe I : produits végétaux alimentaires et noms scientifiques",
        url: "https://legislation.gov.uk/eur/2018/62/adopted/data.pdf",
      },
      {
        publisher: "Agroscope (Suisse)",
        title: "TPPT : Toxic Plants – PhytoToxins Database",
        url: "https://www.agroscope.admin.ch/en/toxic-plants-phytotoxin-tppt-database",
      },
      {
        publisher: "University of Tennessee Extension",
        title: "W1128-C : plantes et animaux de compagnie",
        url: "https://uthort.tennessee.edu/wp-content/uploads/sites/228/2025/10/W1128C.pdf",
      },
      {
        publisher: "United States Department of Agriculture",
        title: "USDA PLANTS : toxicité",
        url: "https://plants.usda.gov/",
      },
    ],
  },
  {
    topic: "Photos",
    sources: [
      {
        publisher: "iNaturalist",
        title: "iNaturalist, observations et photos",
        url: "https://www.inaturalist.org",
      },
      {
        publisher: "Wikimedia",
        title: "Wikimedia Commons",
        url: "https://commons.wikimedia.org/",
      },
    ],
  },
];
