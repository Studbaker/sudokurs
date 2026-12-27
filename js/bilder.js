/* Laget av bygg/laas_bok.py fra bilder.json i Min første sudoku. Bilde 1 står for tallet 1, og så videre. */
const BILDER = {
"himmel": [
{
"navn": "sol",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"50\" cy=\"50\" r=\"21\" fill=\"#fff\"/><path d=\"M79.0 50.0 L93.0 50.0 M70.5 70.5 L80.4 80.4 M50.0 79.0 L50.0 93.0 M29.5 70.5 L19.6 80.4 M21.0 50.0 L7.0 50.0 M29.5 29.5 L19.6 19.6 M50.0 21.0 L50.0 7.0 M70.5 29.5 L80.4 19.6\" fill=\"none\"/></g></svg>"
},
{
"navn": "måne",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M72 10 C44 10 26 28 26 50 C26 72 44 90 72 90 C56 80 48 66 48 50 C48 34 56 20 72 10 Z\" fill=\"#fff\"/></g></svg>"
},
{
"navn": "stjerne",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M50.0 10.0 L60.6 39.4 L91.8 40.4 L67.1 59.6 L75.9 89.6 L50.0 72.0 L24.1 89.6 L32.9 59.6 L8.2 40.4 L39.4 39.4 Z\" fill=\"#fff\"/></g></svg>"
},
{
"navn": "sky",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M26 76 C6 76 6 50 24 49 C22 28 50 20 58 38 C72 28 86 42 79 53 C96 56 94 76 78 76 Z\" fill=\"#fff\"/></g></svg>"
}
],
"dyr": [
{
"navn": "katt",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M18 12 L38 27 C46 25 54 25 62 27 L82 12 L84 50 C86 74 70 88 50 88 C30 88 14 74 16 50 Z\" fill=\"#fff\"/><circle cx=\"36\" cy=\"50\" r=\"4.5\" fill=\"#000\"/><circle cx=\"64\" cy=\"50\" r=\"4.5\" fill=\"#000\"/><path d=\"M45 61 L55 61 L50 67 Z\" fill=\"#000\"/><path d=\"M50 67 C50 75 41 76 38 72 M50 67 C50 75 59 76 62 72\" fill=\"none\"/></g></svg>"
},
{
"navn": "fisk",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M66 50 L92 28 L92 72 Z\" fill=\"#fff\"/><path d=\"M8 50 C20 22 52 20 72 50 C52 80 20 78 8 50 Z\" fill=\"#fff\"/><circle cx=\"26\" cy=\"45\" r=\"4\" fill=\"#000\"/><path d=\"M42 34 C50 44 50 56 42 66\" fill=\"none\"/></g></svg>"
},
{
"navn": "fugl",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M74 34 L93 41 L74 47 Z\" fill=\"#fff\"/><path d=\"M8 40 C22 48 30 46 42 40 C44 16 78 16 78 40 C80 66 62 78 44 76 C24 74 12 58 8 40 Z\" fill=\"#fff\"/><circle cx=\"63\" cy=\"35\" r=\"4\" fill=\"#000\"/><path d=\"M30 54 C38 66 52 64 56 50\" fill=\"none\"/><path d=\"M42 76 L42 91 M54 75 L54 91 M36 91 L46 91 M48 91 L60 91\" fill=\"none\"/></g></svg>"
},
{
"navn": "marihøne",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M43 18 L34 6 M57 18 L66 6\" fill=\"none\"/><circle cx=\"50\" cy=\"27\" r=\"15\" fill=\"#000\"/><ellipse cx=\"50\" cy=\"59\" rx=\"33\" ry=\"32\" fill=\"#fff\"/><path d=\"M50 27 L50 91\" fill=\"none\"/><circle cx=\"34\" cy=\"50\" r=\"5.5\" fill=\"#000\"/><circle cx=\"66\" cy=\"50\" r=\"5.5\" fill=\"#000\"/><circle cx=\"36\" cy=\"70\" r=\"5.5\" fill=\"#000\"/><circle cx=\"64\" cy=\"70\" r=\"5.5\" fill=\"#000\"/></g></svg>"
}
],
"mat": [
{
"navn": "eple",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M50 32 C50 22 53 14 60 8\" fill=\"none\"/><path d=\"M54 22 C60 10 76 10 82 14 C78 26 64 28 54 22 Z\" fill=\"#fff\"/><path d=\"M50 34 C36 24 14 32 14 56 C14 78 34 96 50 86 C66 96 86 78 86 56 C86 32 64 24 50 34 Z\" fill=\"#fff\"/></g></svg>"
},
{
"navn": "gulrot",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M50 32 C36 26 32 14 34 6 C44 10 48 18 50 28 C48 16 50 8 54 4 C60 10 58 20 53 28 C56 18 64 12 72 12 C72 22 64 30 50 32 Z\" fill=\"#fff\"/><path d=\"M50 96 C38 78 30 58 30 42 C32 26 68 26 70 42 C70 58 62 78 50 96 Z\" fill=\"#fff\"/><path d=\"M31 48 L45 48 M69 57 L56 57 M37 68 L48 68\" fill=\"none\"/></g></svg>"
},
{
"navn": "is",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M28 46 L50 95 L72 46 Z\" fill=\"#fff\"/><path d=\"M36 63 L58 48 M43 79 L68 55 M64 63 L42 48 M57 79 L32 55\" fill=\"none\"/><path d=\"M24 46 C16 20 34 6 50 6 C66 6 84 20 76 46 C70 54 64 46 58 48 C52 54 46 50 42 47 C36 54 28 52 24 46 Z\" fill=\"#fff\"/></g></svg>"
},
{
"navn": "ost",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8 54 L68 20 C82 26 92 40 92 54 Z\" fill=\"#fff\"/><path d=\"M8 54 L92 54 L92 84 L8 84 Z\" fill=\"#fff\"/><circle cx=\"30\" cy=\"69\" r=\"6.5\" fill=\"#fff\"/><circle cx=\"56\" cy=\"72\" r=\"5\" fill=\"#fff\"/><circle cx=\"76\" cy=\"66\" r=\"6.5\" fill=\"#fff\"/><circle cx=\"64\" cy=\"40\" r=\"5\" fill=\"#fff\"/></g></svg>"
}
],
"reise": [
{
"navn": "bil",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 72 L6 54 C6 48 12 46 22 45 L34 27 L66 27 L79 45 C90 46 94 50 94 58 L94 72 Z\" fill=\"#fff\"/><path d=\"M32 45 L39 34 L48 34 L48 45 Z M54 45 L54 34 L62 34 L69 45 Z\" fill=\"#fff\"/><circle cx=\"27\" cy=\"72\" r=\"11\" fill=\"#fff\"/><circle cx=\"73\" cy=\"72\" r=\"11\" fill=\"#fff\"/><circle cx=\"27\" cy=\"72\" r=\"3\" fill=\"#000\"/><circle cx=\"73\" cy=\"72\" r=\"3\" fill=\"#000\"/></g></svg>"
},
{
"navn": "båt",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M50 68 L50 8\" fill=\"none\"/><path d=\"M55 12 L86 60 L55 60 Z\" fill=\"#fff\"/><path d=\"M45 22 L45 60 L18 60 Z\" fill=\"#fff\"/><path d=\"M8 68 L92 68 C88 82 80 90 70 90 L30 90 C20 90 12 82 8 68 Z\" fill=\"#fff\"/></g></svg>"
},
{
"navn": "ballong",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M37 62 L43 78 M63 62 L57 78\" fill=\"none\"/><path d=\"M50 5 C26 5 14 22 18 40 C21 54 32 60 37 64 L63 64 C68 60 79 54 82 40 C86 22 74 5 50 5 Z\" fill=\"#fff\"/><path d=\"M50 5 C36 20 36 48 44 64 M50 5 C64 20 64 48 56 64\" fill=\"none\"/><path d=\"M39 78 L61 78 L58 95 L42 95 Z\" fill=\"#fff\"/></g></svg>"
},
{
"navn": "rakett",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M34 52 L16 74 L18 84 L34 74 Z M66 52 L84 74 L82 84 L66 74 Z\" fill=\"#fff\"/><path d=\"M42 78 L50 97 L58 78 Z\" fill=\"#fff\"/><path d=\"M50 4 C36 16 32 34 34 54 L36 78 L64 78 L66 54 C68 34 64 16 50 4 Z\" fill=\"#fff\"/><circle cx=\"50\" cy=\"42\" r=\"9\" fill=\"#fff\"/></g></svg>"
}
],
"natur": [
{
"navn": "fjell",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 86 L42 16 L62 52 L72 38 L96 86 Z\" fill=\"#fff\"/><path d=\"M28 42 L36 50 L42 42 L49 51 L56 41\" fill=\"none\"/></g></svg>"
},
{
"navn": "gran",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M43 78 L57 78 L57 95 L43 95 Z\" fill=\"#fff\"/><path d=\"M50 5 L70 31 L60 31 L78 55 L66 55 L86 79 L14 79 L34 55 L22 55 L40 31 L30 31 Z\" fill=\"#fff\"/></g></svg>"
},
{
"navn": "blomst",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M50 50 L50 96\" fill=\"none\"/><path d=\"M50 84 C58 68 74 68 82 72 C76 86 62 90 50 84 Z\" fill=\"#fff\"/><circle cx=\"50.0\" cy=\"17.0\" r=\"12.5\" fill=\"#fff\"/><circle cx=\"66.2\" cy=\"28.7\" r=\"12.5\" fill=\"#fff\"/><circle cx=\"60.0\" cy=\"47.8\" r=\"12.5\" fill=\"#fff\"/><circle cx=\"40.0\" cy=\"47.8\" r=\"12.5\" fill=\"#fff\"/><circle cx=\"33.8\" cy=\"28.7\" r=\"12.5\" fill=\"#fff\"/><circle cx=\"50\" cy=\"34\" r=\"10\" fill=\"#fff\"/></g></svg>"
},
{
"navn": "sopp",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M38 52 C40 68 36 80 32 90 L68 90 C64 80 60 68 62 52 Z\" fill=\"#fff\"/><path d=\"M8 54 C8 24 28 10 50 10 C72 10 92 24 92 54 C74 60 26 60 8 54 Z\" fill=\"#fff\"/><circle cx=\"34\" cy=\"34\" r=\"6.5\" fill=\"#fff\"/><circle cx=\"58\" cy=\"25\" r=\"6\" fill=\"#fff\"/><circle cx=\"70\" cy=\"43\" r=\"6\" fill=\"#fff\"/></g></svg>"
}
],
"hjemme": [
{
"navn": "hus",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M18 46 L18 92 L82 92 L82 46\" fill=\"#fff\"/><path d=\"M68 26 L68 12 L78 12 L78 36\" fill=\"#fff\"/><path d=\"M6 50 L50 10 L94 50 Z\" fill=\"#fff\"/><path d=\"M26 92 L26 64 L44 64 L44 92\" fill=\"#fff\"/><path d=\"M56 62 L73 62 L73 78 L56 78 Z M64.5 62 L64.5 78 M56 70 L73 70\" fill=\"#fff\"/></g></svg>"
},
{
"navn": "nøkkel",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M43 45 L92 45 L92 68 L82 68 L82 55 L74 55 L74 64 L64 64 L64 55 L43 55 Z\" fill=\"#fff\"/><circle cx=\"27\" cy=\"50\" r=\"20\" fill=\"#fff\"/><circle cx=\"27\" cy=\"50\" r=\"8\" fill=\"#fff\"/></g></svg>"
},
{
"navn": "paraply",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M50 50 L50 82 C50 95 32 95 32 83\" fill=\"none\"/><path d=\"M50 14 L50 6\" fill=\"none\"/><path d=\"M6 54 C8 28 28 14 50 14 C72 14 92 28 94 54 C86 46 72 46 65 54 C58 46 42 46 35 54 C28 46 14 46 6 54 Z\" fill=\"#fff\"/><path d=\"M50 14 C40 24 35 38 35 54 M50 14 C60 24 65 38 65 54\" fill=\"none\"/></g></svg>"
},
{
"navn": "kopp",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M70 42 C96 38 96 74 66 72 M71 51 C84 49 84 65 68 63\" fill=\"none\"/><path d=\"M14 34 L74 34 L68 84 C67 88 64 90 60 90 L28 90 C24 90 21 88 20 84 Z\" fill=\"#fff\"/><path d=\"M34 26 C28 20 40 14 34 7 M54 26 C48 20 60 14 54 7\" fill=\"none\"/></g></svg>"
}
],
"former": [
{
"navn": "sirkel",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"50\" cy=\"50\" r=\"37\" fill=\"#fff\"/></g></svg>"
},
{
"navn": "trekant",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M50 12 L91 84 L9 84 Z\" fill=\"#fff\"/></g></svg>"
},
{
"navn": "firkant",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M16 16 L84 16 L84 84 L16 84 Z\" fill=\"#fff\"/></g></svg>"
},
{
"navn": "kryss",
"svg": "<svg aria-hidden=\"true\" viewBox=\"0 0 100 100\"><g stroke=\"#000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M18 18 L82 82 M82 18 L18 82\" fill=\"none\"/></g></svg>"
}
]
};
