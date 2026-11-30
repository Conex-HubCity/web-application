# Préinscription Mentor

Entrée : « Devenir mentor » → « Remplir le formulaire » → /fr/preinscription/mentor ou /en/preinscription/mentor. La page est exclue de l’indexation.

## Enregistrement

POST /api/preinscriptions/mentor valide tous les champs, un à trois domaines, les langues, les précisions « Autre », les limites de taille, la majorité et le consentement. Le profil, la langue et les accords horodatés/versionnés sont enregistrés dans mentor_preregistrations. Aucun compte ni candidature validée ne sont créés. Aucun email automatique n’est envoyé à cette étape.

La confirmation suit uniquement une sauvegarde réussie. Une erreur conserve les champs saisis. Une clé d’idempotence empêche les doublons lors d’une nouvelle tentative du même envoi. Une adresse non authentifiée ne permet jamais de remplacer un profil existant : les emails ne sont pas uniques. Aucun endpoint public ne donne accès aux réponses.

Protection : origine autorisée selon APP_URL, JSON limité à 32 Kio même sans Content-Length, validation explicite des champs, cinq nouveaux envois par adresse sur quinze minutes, erreurs sans détails internes. Les réponses sont privées et non mises en cache. La clé de limitation est un SHA-256 de l’adresse normalisée et du contexte de préinscription. Cette limite par adresse ne remplace pas une éventuelle limitation globale à l’hébergement.

Déploiement : npm run db:deploy puis npm run db:generate.

## Étape 2

Le profil est sauvegardé à l’étape 1 ; l’étape 2 redirige vers Stripe Checkout pour un paiement obligatoire de 30 USD. Le navigateur ne peut pas déclarer le paiement : le retour serveur et le webhook vérifient la session Stripe, le montant, la devise, le mode et les métadonnées avant de finaliser la préinscription.

`paymentStatus` vaut `UNPAID` à l’enregistrement et passe à `PAID` avec `paidAt` uniquement après confirmation Stripe. Un remboursement total remet la préinscription à `UNPAID` et renseigne `refundedAt`. Une contrainte SQL impose la cohérence des dates. Aucun champ envoyé par le navigateur ne permet de déclarer un paiement. L’index `(paymentStatus, createdAt)` permet de filtrer et trier les profils payés/non payés.

Le Checkout est hébergé par Stripe. CNX ne reçoit aucune donnée de carte et conserve uniquement les références de session et d’intention nécessaires à la vérification et à l’idempotence.

Les inscriptions de comptes Mentor et Mentee restent fermées avec HTTP 403 selon les réglages existants. La FAQ reste confiée au collaborateur.
