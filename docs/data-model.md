# Modèle de données

Source de vérité : `src/main/db/schema.ts` (Drizzle). Migrations : `drizzle/`.

```
country 1 ──< banknote >── 1 currency
                 │
                 └──< banknote_image (0..2 : front, back)
```

## country

| Colonne | Type | Contraintes | Notes |
|---|---|---|---|
| id | integer | PK autoincrement | |
| iso_code | text | unique, nullable | ISO 3166-1 alpha-2 ; null pour un pays disparu (URSS, Yougoslavie…) |
| name | text | not null, unique | nom français |

Pré-remplie au premier lancement avec les 249 codes ISO 3166-1, les noms venant de
`Intl.DisplayNames('fr')`.

## currency

| Colonne | Type | Contraintes | Notes |
|---|---|---|---|
| id | integer | PK autoincrement | |
| iso_code | text | unique, nullable | ISO 4217 ; null pour une monnaie historique sans code actuel |
| name | text | not null, unique | nom français, majuscule initiale |

Pré-remplie avec 160 codes ISO 4217 en circulation (hors métaux, fonds et codes de test).
Une monnaie n'est pas rattachée à un pays (l'euro est partagé) : le lien pays/monnaie se fait
au niveau du billet.

## banknote

| Colonne | Type | Contraintes | Notes |
|---|---|---|---|
| id | integer | PK autoincrement | |
| country_id | integer | not null, FK country ON DELETE RESTRICT | |
| currency_id | integer | not null, FK currency ON DELETE RESTRICT | |
| face_value | real | not null, > 0 | valeur faciale (ex. 0.5, 100, 10000) |
| issue_year | integer | nullable | année d'émission |
| front_description | text | nullable | description du recto |
| back_description | text | nullable | description du verso |
| watermark_description | text | nullable | description du filigrane |
| width_mm | real | nullable | largeur en mm |
| length_mm | real | nullable | longueur en mm |
| condition | text | nullable, CHECK dans l'échelle | `UNC AU XF VF F VG G P` (`src/shared/condition.ts`) |
| notes | text | nullable | notes libres |
| created_at | text | not null, défaut now | ISO 8601 UTC |
| updated_at | text | not null, défaut now | à mettre à jour à chaque modification (y compris des images) |

Index : `country_id`, `currency_id`, `issue_year`.

## banknote_image

| Colonne | Type | Contraintes | Notes |
|---|---|---|---|
| banknote_id | integer | FK banknote ON DELETE CASCADE | |
| side | text | `front` ou `back` | |
| mime_type | text | not null | type de l'image stockée (`image/jpeg`) |
| image | blob | not null | image pleine taille, normalisée (voir ci-dessous) |
| thumbnail | blob | not null | vignette pour la galerie |

PK : (`banknote_id`, `side`).

Traitement des images (côté main, avec `nativeImage` d'Electron, sans dépendance) :
- entrée : octets JPEG ou PNG reçus via l'IPC ; si l'image est vide ou illisible → erreur `INVALID_IMAGE` ;
- `image` : réduite si le plus grand côté dépasse 2400 px, réencodée en JPEG qualité 90 ;
- `thumbnail` : plus grand côté 400 px, JPEG qualité 80.

## État de conservation

| Code | Libellé |
|---|---|
| UNC | Neuf |
| AU | Splendide |
| XF | Superbe |
| VF | Très très beau |
| F | Très beau |
| VG | Beau |
| G | Assez beau |
| P | Médiocre |
