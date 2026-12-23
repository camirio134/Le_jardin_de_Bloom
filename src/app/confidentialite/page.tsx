import type { Metadata } from "next";
import { LegalPage, LegalSection } from "@/components/legal/LegalPage";
import { getAiRecipient } from "@/config/ai-disclosure";
import { getEnv } from "@/config/env";
import { LEGAL } from "@/config/legal";
import { SITE_CONFIG } from "@/config/site";

/** Lit la configuration du serveur : jamais figée au moment du build. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Politique de confidentialité" };

/** Textes RGPD (art. 13). Les destinataires suivent la configuration réelle du site. */
export default function PrivacyPolicyPage() {
  const env = getEnv();
  const ai = getAiRecipient(env.AI_PROVIDER);
  const realWeather = env.WEATHER_PROVIDER === "real";
  const mail = (
    <a href={`mailto:${LEGAL.contactEmail}`} className="underline">
      {LEGAL.contactEmail}
    </a>
  );

  return (
    <LegalPage title="Politique de confidentialité" updated={LEGAL.lastUpdated}>
      <p>
        Cette page explique quelles données {SITE_CONFIG.name} utilise, pourquoi, et comment tu gardes la main dessus. Tes
        données ne sont ni vendues, ni utilisées pour de la publicité.
      </p>

      <LegalSection title="Qui est responsable de tes données ?">
        <p>
          {LEGAL.controllerName}, éditeur de {SITE_CONFIG.name}. Pour toute question ou demande : {mail}.
        </p>
      </LegalSection>

      <LegalSection title="Quelles données, et pourquoi ?">
        <ul className="list-disc space-y-3 pl-5">
          <li>
            <strong>Ton compte</strong> (prénom, email, mot de passe chiffré de façon irréversible) : te connecter et
            retrouver ton jardin. Base légale : exécution du service que tu demandes. Ces informations sont obligatoires pour
            créer un compte.
          </li>
          <li>
            <strong>Ton jardin</strong> (plantes, notes, emplacements, soins, rappels, badges, messages échangés avec Bloom) :
            faire fonctionner le suivi. Base légale : exécution du service.
          </li>
          <li>
            <strong>Ton profil</strong> (ville, lieu et nombre de tes plantes, animaux) : adapter la météo et les conseils.
            Base légale : exécution du service. Ta ville est facultative : sans elle, la météo ne s&apos;affiche pas. Nous
            n&apos;utilisons jamais la position GPS de ton appareil.
          </li>
          <li>
            <strong>Tes photos de plantes</strong> : identifier la plante, observer sa santé et suivre son évolution. Base
            légale : exécution du service. La position GPS et les autres informations cachées dans le fichier sont supprimées
            avant tout enregistrement ou analyse. Évite de photographier des personnes ou des documents.
          </li>
          <li>
            <strong>Ta photo de profil</strong>, si tu en ajoutes une : personnaliser ton espace. Base légale : exécution du
            service. Elle est facultative, visible seulement dans ton compte, et tu peux la retirer depuis ton profil.
          </li>
          <li>
            <strong>Des données techniques</strong> (adresse IP, journaux du serveur) : sécurité et bon fonctionnement du site.
            Base légale : notre intérêt légitime à protéger le service.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Qui reçoit ces données ?">
        <p>L&apos;éditeur du site, et les prestataires techniques strictement nécessaires :</p>
        <ul className="list-disc space-y-3 pl-5">
          <li>
            <strong>Vercel</strong> (États-Unis) : hébergement du site et des photos.
          </li>
          <li>
            <strong>Neon, groupe Databricks</strong> (États-Unis) : hébergement de la base de données.
          </li>
          {ai && (
            <li>
              <strong>{ai.name}</strong> ({ai.country}) : analyse des photos que tu envoies dans le Scanner. Ton nom et ton
              email ne lui sont pas transmis.
            </li>
          )}
          {realWeather && (
            <li>
              <strong>MET Norway</strong> (Norvège), et <strong>Open-Meteo</strong> en secours : reçoivent la position de ta ville
              pour fournir la météo, sans aucune information sur toi.
            </li>
          )}
          <li>
            <strong>geo.api.gouv.fr</strong> (service de l&apos;État français) : propose les noms de villes pendant que tu
            tapes. Il reçoit le texte saisi et ton adresse IP.
          </li>
          <li>
            <strong>iNaturalist et Wikimedia</strong> (États-Unis) : les photos des fiches plantes sont affichées directement depuis
            leurs serveurs, qui reçoivent ton adresse IP. Ton nom et ton email ne leur sont pas transmis.
          </li>
        </ul>
        <p>
          Les photos sont stockées à une adresse longue et impossible à deviner, qui n&apos;est affichée que dans ton compte.
          Toute personne à qui tu donnerais cette adresse pourrait toutefois voir la photo.
        </p>
      </LegalSection>

      <LegalSection title="Transfert hors de l’Union européenne">
        <p>
          Le site, la base de données et les photos sont hébergés aux États-Unis. Pour ces transferts, Vercel déclare être{" "}
          <a href="https://vercel.com/kb/guide/is-vercel-certified-under-dpf" className="underline" rel="noreferrer" target="_blank">
            certifié
          </a>{" "}
          au cadre de protection des données UE–États-Unis (Data Privacy Framework), et Neon déclare{" "}
          <a href="https://neon.com/blog/gdpr-compliance-and-neon" className="underline" rel="noreferrer" target="_blank">
            s&apos;appuyer sur ce même cadre
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="Combien de temps ?">
        <ul className="list-disc space-y-2 pl-5">
          <li>Tes données sont conservées tant que ton compte existe.</li>
          <li>Une plante, une photo ou un compte supprimé est effacé immédiatement du site, sans corbeille.</li>
          <li>
            Des copies techniques peuvent subsister quelques jours chez nos hébergeurs avant d&apos;être écrasées, de même que
            les journaux du serveur.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Tes droits">
        <p>
          Tu peux accéder à tes données, les corriger, les effacer, les récupérer, limiter leur utilisation ou t&apos;y
          opposer, et retirer un consentement. La plupart de ces actions se font seul dans{" "}
          <strong>Paramètres → Confidentialité &amp; données</strong>. Pour le reste, écris à {mail} : la réponse arrive sous un
          mois au maximum.
        </p>
        <p>
          Si tu penses que tes droits ne sont pas respectés, tu peux adresser une réclamation à la{" "}
          <a href="https://www.cnil.fr/fr/plaintes" className="underline" rel="noreferrer" target="_blank">
            CNIL
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="Signaler un problème">
        <p>
          La page « Signaler un problème » prépare un email que tu envoies toi-même. Le site n&apos;en garde aucune copie ; ton
          message et ton adresse servent uniquement à te répondre et à corriger le problème (intérêt légitime).
        </p>
      </LegalSection>

      <LegalSection title="Cookies">
        <p>
          Le site utilise uniquement les cookies indispensables à ta connexion et à sa sécurité, et garde le brouillon du
          questionnaire de bienvenue dans ton navigateur jusqu&apos;à ce que tu le termines. Il n&apos;y a ni publicité, ni
          mesure d&apos;audience, ni traceur : c&apos;est pourquoi aucun bandeau de cookies ne s&apos;affiche.
        </p>
      </LegalSection>

      <LegalSection title="Intelligence artificielle">
        <p>
          Les identifications et scores de santé sont calculés automatiquement, à titre indicatif, et portent sur la plante.
          Aucune décision automatique n&apos;est prise à ton sujet.
        </p>
      </LegalSection>

      <LegalSection title="Mineurs">
        <p>Il faut avoir au moins {LEGAL.minimumAge} ans pour créer un compte.</p>
      </LegalSection>
    </LegalPage>
  );
}
