# Cómo cambiar el color de alerta de Alerta Confluencia

**La forma fácil:** usá el Panel de alertas en https://climamundial.github.io/alerta-confluencia/admin.html (necesita una llave de GitHub; el panel explica cómo crearla). Lo de abajo es para editar el archivo a mano.

Todas las apps leen el archivo **alerta.json** de este repositorio cada vez que se abren y cada 5 minutos mientras están abiertas. Cuando lo cambiás, el cambio llega a todos en 1 a 10 minutos (GitHub Pages tarda un poco en publicar).

## Pasos

1. En GitHub, abrí **alerta.json** y tocá el lápiz (Edit).
2. Cambiá el color de la región o de la localidad.
3. Cambiá la fecha de **actualizado**.
4. Tocá **Commit changes**.

## Colores posibles

`normal` (sin alerta) · `meteorologica` · `blanca` · `verde` · `amarilla` · `roja` · `evacuacion`

## Qué manda sobre qué

**localidades** manda sobre **regiones**, y **regiones** manda sobre **general**.

## Ejemplos

Alerta amarilla en todo el Alto Valle de Río Negro:

```json
"regiones": { "alto-valle-de-rio-negro": "amarilla" }
```

Alerta roja solo en Cipolletti, con mensaje:

```json
"localidades": { "cipolletti": { "color": "roja", "mensaje": "Evacuar Costa Norte y Costa Sur hacia la barda." } }
```

Volver a la normalidad: poner `normal` en general, y `""` (vacío) en regiones y localidades, que significa «igual que el nivel de arriba». Ojo: `normal` en una región la deja sin alerta aunque general tenga color.

Cuidado con las comas: cada línea dentro de { } lleva coma al final, menos la última.

## Nombres de regiones y localidades

**Norte** → `norte`

- Chos Malal → `chos-malal`
- Andacollo → `andacollo`
- Huinganco → `huinganco`
- Las Ovejas → `las-ovejas`
- Varvarco → `varvarco`
- Tricao Malal → `tricao-malal`
- Taquimilán → `taquimilan`
- Buta Ranquil → `buta-ranquil`
- Barrancas → `barrancas`

**Centro y Agrio** → `centro-y-agrio`

- Las Lajas → `las-lajas`
- Loncopué → `loncopue`
- Bajada del Agrio → `bajada-del-agrio`
- Chorriaca → `chorriaca`
- Caviahue - Copahue → `caviahue-copahue`
- Zapala → `zapala`
- Mariano Moreno → `mariano-moreno`
- Cutral Co → `cutral-co`
- Plaza Huincul → `plaza-huincul`

**Vaca Muerta** → `vaca-muerta`

- Rincón de los Sauces → `rincon-de-los-sauces`
- Añelo → `anelo`
- Sauzal Bonito → `sauzal-bonito`

**Confluencia y Alto Valle** → `confluencia-y-alto-valle`

- Neuquén capital → `neuquen-capital`
- Plottier → `plottier`
- Senillosa → `senillosa`
- Centenario → `centenario`
- Vista Alegre → `vista-alegre`
- San Patricio del Chañar → `san-patricio-del-chanar`

**Limay y embalses** → `limay-y-embalses`

- Villa El Chocón → `villa-el-chocon`
- Picún Leufú → `picun-leufu`
- Piedra del Águila → `piedra-del-aguila`

**Alto Valle de Río Negro** → `alto-valle-de-rio-negro`

- Cipolletti → `cipolletti`
- Cinco Saltos → `cinco-saltos`
- Campo Grande · Villa Manzano → `campo-grande-villa-manzano`
- Contralmirante Cordero · Barda del Medio → `contralmirante-cordero-barda-del-medio`
- Fernández Oro → `fernandez-oro`
- Allen → `allen`
- General Roca → `general-roca`
- Cervantes → `cervantes`
- Mainqué → `mainque`
- Ingeniero Huergo → `ingeniero-huergo`
- General Enrique Godoy → `general-enrique-godoy`
- Villa Regina → `villa-regina`
- Chichinales → `chichinales`
- Valle Azul → `valle-azul`
- Catriel → `catriel`

**Cordillera** → `cordillera`

- Aluminé → `alumine`
- Villa Pehuenia - Moquehue → `villa-pehuenia-moquehue`
- Junín de los Andes → `junin-de-los-andes`
- San Martín de los Andes → `san-martin-de-los-andes`
- Villa La Angostura → `villa-la-angostura`
- Villa Traful → `villa-traful`

## Importante

El color de la app es un apoyo. La alerta oficial la dan la AIC, el SMN y Defensa Civil. Cargá solo alertas confirmadas por esas fuentes.
