# RGPD — Le Jardin de Bloom

Responsable et contact : `src/config/legal.ts`. Les textes publics sont dans
`/confidentialite` et `/mentions-legales`.

## Registre des traitements (art. 30)

| Traitement | Données | Base légale | Destinataires | Durée |
|---|---|---|---|---|
| Compte et connexion | prénom, email, empreinte du mot de passe | contrat | Vercel, Neon | vie du compte |
| Suivi du jardin | plantes, notes, soins, rappels, badges, messages à Bloom | contrat | Vercel, Neon | vie du compte |
| Profil | ville (facultative), lieu, nombre de plantes, animaux | contrat | Vercel, Neon, MET Norway ou Open-Meteo (ville seule) | vie du compte |
| Photos et analyses | photos sans métadonnées, scores | contrat | Vercel, Neon, service d'IA selon `AI_PROVIDER` | vie du compte |
| Photo de profil (facultative) | image réduite, sans métadonnées | contrat | Vercel, Neon | jusqu'au retrait |
| Photos des fiches plantes | adresse IP | intérêt légitime | iNaturalist (AWS), Wikimedia | selon ces services |
| Signalement d'un problème | email envoyé par la personne | intérêt légitime | messagerie du responsable | le temps du traitement |
| Sécurité | adresse IP, journaux | intérêt légitime | Vercel | durée fixée par l'hébergeur |

## Droits : où est le code

- Accès et portabilité : `exportUserDataAction`.
- Effacement : `src/server/services/erasure-service.ts` (compte, plante, photos), effectif et sans corbeille.
- Rectification : `/settings` ; l'email se modifie sur demande au contact.

## Points restants

- L'accord de sous-traitance de Vercel (art. 28) ne vise que les offres Pro et Enterprise, pas Hobby.
- Base, photos et fonctions sont hébergées aux États-Unis (`iad1`).
- Le stockage des photos est public par adresse ; un stockage privé demande un nouveau Blob store.
- Aucune suppression automatique des comptes inactifs.
- Pas de limite sur le nombre d'essais de connexion.

## Avant d'activer un service d'IA réel

Le nom du destinataire s'affiche seul (`src/config/ai-disclosure.ts`). Vérifier
avant les conditions du fournisseur : certaines offres gratuites réutilisent les
contenus envoyés ou excluent les utilisateurs de l'Espace économique européen.
