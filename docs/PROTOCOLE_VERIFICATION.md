# Protocole de vérification des déclarations

Dernière révision : 8 décembre 2026.

## Règle fondamentale : distinguer la déclaration de la transcription

Un site officiel n’est pas une garantie que la retranscription des propos est exacte.
Si un texte attribue une formulation litigieuse à un orateur, **vérifier les paroles dans l’audio ou la vidéo d’origine**, avec un lien et un horodatage. Une publication originale écrite et signée (ou un message sur un compte personnel authentifié) peut prouver l’attribution du propos écrit. Une transcription seule ne suffit pas pour attribuer un lapsus ou une erreur de langage.

**Cas d’école (22/11/2026)** : une retranscription d’un discours de Jean-Luc Mélenchon semblait inverser « SMIG » et « SMIC », tandis qu’une publication du même orateur donnait la chronologie correcte. Le verdict « contredit » avait été publié prématurément. **La fiche a été retirée**. Sans contrôle de la vidéo, ne pas attribuer cette inversion à l’orateur.

## Liste de contrôle avant publication

1. **Identification de la source primaire** : auteur du propos, date réelle, URL directe, contexte et mots exacts. Distinguer discours, entretien, message personnel, texte signé, programme collectif ou commentaire du parti.
2. **Fidélité de l’attribution** : pour les propos oraux, appliquer les voies d’attribution ci-dessous. Le contrôle audiovisuel horodaté est impératif pour une formulation litigieuse, une erreur de langage présumée, une ambiguïté matérielle ou une divergence entre sources. Une correction visible du même auteur rend la première version suspecte.
3. **Recherche des contradictions** : comparer les autres versions primaires du propos. Si les versions divergent, **suspendre l’attribution litigieuse et le verdict**, et demander un contrôle humain.
4. **Contrôle du fait, distinct de l’attribution** : rechercher une preuve indépendante, dater ses chiffres, vérifier champ, période, dénominateurs, définition et incertitudes. Un communiqué de campagne ne valide pas ses propres statistiques.
5. **Choix de catégorie** : « confirmé », « à nuancer », « contredit » uniquement si les preuves étayent ce jugement. Sinon « indéterminé » pour une affirmation examinée sans preuve concluante ou « à vérifier » si le contrôle reste incomplet.
6. **Pas d’inférence sur l’intention** : aucune note d’honnêteté, aucune interprétation de bonne ou mauvaise foi à partir de la seule exactitude d’une affirmation.
7. **Correction publique** : retirer ou corriger la fiche, dater la correction, conserver une trace explicite et chercher les autres entrées issues de la même source.
8. **Échantillonnage** : ne pas sélectionner uniquement les erreurs d’un responsable. Travailler sur les mêmes critères pour toutes les personnes.

## Voies d’attribution admissibles

- Source originale écrite, signée ou compte personnel authentifié : attribution directe.
- Audio ou vidéo effectivement contrôlé : attribution directe avec horodatage réel.
- Transcription officielle identifiant clairement l’orateur, la date et le contexte : attribution documentaire, en paraphrasant le sens non litigieux et en indiquant publiquement que l’enregistrement n’a pas été contrôlé. Vérifier les divergences et les éventuelles corrections.
- Citations concordantes de deux médias éditorialement indépendants : attribution documentaire, après consultation des deux sources et vérification qu’elles ne reprennent pas la même dépêche, transcription ou source intermédiaire. Paraphraser et expliciter la limite.
- Transcription automatique ou non officielle : attribution documentaire uniquement après recoupement indépendant du sens, selon les mêmes exigences que les citations concordantes.

Ne jamais présenter une attribution documentaire comme un verbatim authentifié. En cas de doute matériel, ne pas publier avant contrôle original. Une déclaration collective doit rester présentée comme telle et ne peut être attribuée personnellement sans preuve explicite. Une publication du parti ne prouve pas automatiquement une déclaration du candidat.

L’attribution et la vérification du fond sont deux opérations distinctes. Les pistes non authentifiées peuvent être étudiées et conservées dans la file documentaire, sans verdict public. Une attribution documentaire conforme permet de publier une vérification factuelle indépendante sans exiger l’écoute systématique.

## Métadonnées obligatoires pour les prochaines affirmations

Le champ `sourceAudit` est obligatoire pour chaque **nouvelle entrée** ou changement de verdict d’une entrée historique. Il contient :

```json
{
  "sourceType": "original_video",
  "originalUrl": "https://URL-ORIGINALE",
  "sourceExcerpt": "Extrait exact consulté, sans correction silencieuse.",
  "originalChecked": true,
  "attributionVerified": true,
  "checkedAt": "2026-11-22",
  "originalMediaTimestamp": "01:12:34",
  "conflictingSources": [],
  "verificationMethod": "Décrire l'accès à l'original, le contexte, la méthode et les limites de l'attribution.",
  "independentEvidenceVerified": true,
  "editorialStatus": "preliminary"
}
```

`sourceType` admis : `original_video`, `original_audio`, `original_post`, `signed_text`, `signed_statement`, `direct_interview`. Pour `original_video` ou `original_audio`, l'horodatage est obligatoire. `direct_interview` exige également un passage audio/vidéo et son horodatage lorsqu'il s'agit d'une citation orale.

Types supplémentaires : `official_transcript`, `corroborated_reporting`, `corroborated_transcript`. Pour ces trois types, renseigner `sourceChecked: true`, `originalChecked: false`, `attributionVerified: true`, `wordingDisputed: false`, `attributionDisclosure` (limite explicitement reproduite dans le champ public `context`), et laisser `rawQuote` vide. Pour les deux types corroborés, ajouter `attributionSources` (au moins deux URL distinctes consultées dont la source principale) et `attributionIndependenceVerified: true`. Le champ `originalUrl` désigne alors l’URL du document d’attribution effectivement consulté, pas un enregistrement supposé visionné. Consigner dans `verificationMethod` les contrôles de contexte et les limites.

Si une version originale contredit la retranscription ou si une formulation déterminante est ambiguë, suspendre la publication du verdict jusqu’au contrôle audiovisuel original. Ne jamais inventer un horodatage.

Une conclusion `confirme`, `nuance` ou `contredit` nécessite `independentEvidenceVerified: true` et des sources complémentaires vérifiables. `attente` est préférable en cas de doute.

## Contrôle automatisé

Le script `scripts/validate-claims.mjs` vérifie la cohérence des fichiers, la présence de preuves et la traçabilité des nouvelles entrées. Il ne peut pas établir tout seul qu’une vidéo a réellement été écoutée, qu’une personne est bien l’auteur d’un message ni qu’une statistique est exacte. Ces vérifications restent des actes documentaires.

Le fichier `data/legacy-claim-ids.json` fige les fiches existantes au moment de l’ajout de ce protocole. **Elles ne sont pas considérées comme rétrospectivement validées.** Les reprendre progressivement, en priorité celles qui classent une déclaration « contredite » ou « confirmée ».

L'absence de résultat conforme signifie **aucune publication de verdict**, même si le volume de données progresse moins vite.
