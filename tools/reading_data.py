# German glosses for the course base forms and comprehension questions per chapter.
import json
GL={
'być':'sein','czy':'ob (Fragewort); oder','dom':'Haus, Zuhause','gdzie':'wo','herbata':'Tee','i':'und','ja':'ich','kawa':'Kaffee','kot':'Katze, Kater','mama':'Mama','mleko':'Milch','my':'wir','nie':'nein, nicht','okno':'Fenster','pies':'Hund','piwo':'Bier','tak':'ja','tam':'dort','tata':'Papa','ten':'dieser','to':'das, es','tu':'hier','tutaj':'hier','ty':'du','woda':'Wasser','wy':'ihr','a':'und (Gegensatz)',
'ale':'aber','bardzo':'sehr','ciepło':'warm (es ist warm)','ciepły':'warm','dobry':'gut','drogi':'teuer','duży':'groß','jak':'wie','jaki':'was für ein','książka':'Buch','mały':'klein','miasto':'Stadt','mieszkanie':'Wohnung','mieszkać':'wohnen','mój':'mein','niemiecki':'deutsch','nowy':'neu','polski':'polnisch','samochód':'Auto','stary':'alt','tani':'billig','twój':'dein','zimno':'kalt (es ist kalt)','zimny':'kalt','zmęczony':'müde','zły':'schlecht, böse','ładny':'schön, hübsch',
'chleb':'Brot','co':'was','czytać':'lesen','często':'oft','dobrze':'gut (Adverb)','dużo':'viel','dzisiaj':'heute','grać':'spielen','jabłko':'Apfel','jeść':'essen','mieć':'haben','obiad':'Mittagessen','on':'er (ona: sie, ono: es)','po':'nach; po polsku = auf Polnisch','rozumieć':'verstehen','ser':'Käse','teraz':'jetzt','trochę':'ein bisschen','znać':'kennen','śpiewać':'singen',
'bo':'weil, denn','chcieć':'wollen','chodzić':'gehen (regelmäßig); chodź: komm!','dlaczego':'warum','dokąd':'wohin','e-mail':'E-Mail','iść':'gehen (jetzt)','lubić':'mögen, gern tun','mówić':'sprechen','na':'auf, an, zu','pisać':'schreiben','pić':'trinken','rano':'morgens','robić':'machen, tun','sok':'Saft','spacer':'Spaziergang','słyszeć':'hören','wieczór':'Abend (wieczorem: abends)','wino':'Wein',
'brat':'Bruder','gazeta':'Zeitung','kanapka':'Sandwich, belegtes Brot','kochać':'lieben','kolega':'Kollege, Freund','koleżanka':'Kollegin, Freundin','pizza':'Pizza','siostra':'Schwester','widzieć':'sehen','zupa':'Suppe',
'Polska':'Polen','bez':'ohne','cukier':'Zucker','czas':'Zeit','dla':'für','do':'nach, zu, in (wohin)','kino':'Kino','prosić':'bitten (proszę: bitte)','poprosić':'bitten (poproszę: ich hätte gern)','praca':'Arbeit','sklep':'Laden, Geschäft','szkoła':'Schule','z':'mit; aus',
'Niemiec':'Deutscher','Niemka':'Deutsche','Polak':'Pole','Polka':'Polin','chłopak':'Junge, Freund (Partner)','cytryna':'Zitrone','dziewczyna':'Mädchen, Freundin (Partnerin)','lekarka':'Ärztin','lekarz':'Arzt','nauczyciel':'Lehrer','nauczycielka':'Lehrerin','programista':'Programmierer','przyjaciel':'Freund','przyjaciółka':'Freundin','rozmawiać':'sich unterhalten, sprechen','student':'Student','studentka':'Studentin',
'Kraków':'Krakau','Warszawa':'Warschau','biuro':'Büro','film':'Film','kawiarnia':'Café','koncert':'Konzert','myśleć':'denken','o':'über, von','park':'Park','ulica':'Straße','uniwersytet':'Universität','w':'in',
'człowiek':'Mensch (Pl. ludzie)','dziecko':'Kind (Pl. dzieci)','miły':'nett, lieb','rodzice':'Eltern',
'cieszyć':'freuen (cieszyć się: sich freuen)','dziś':'heute','jutro':'morgen','musieć':'müssen','móc':'können','nazywać':'nennen (nazywać się: heißen)','pracować':'arbeiten','się':'sich (reflexiv)','też':'auch','uczyć':'lehren (uczyć się: lernen)',
'cztery':'vier','drugi':'zweiter (druga: zwei Uhr)','dwa':'zwei','dwadzieścia':'zwanzig','dziesięć':'zehn','dziewiąty':'neunter (dziewiąta: neun Uhr)','dziewięć':'neun','euro':'Euro','godzina':'Stunde, Uhr','ile':'wie viel(e)','jeden':'eins, ein','kosztować':'kosten','który':'welcher','lato':'Sommer (latem: im Sommer)','osiem':'acht','pięć':'fünf','rok':'Jahr (lata, lat: Jahre)','siedem':'sieben','sześć':'sechs','trzy':'drei','trzydzieści':'dreißig','tylko':'nur','złoty':'Złoty (Währung)',
'długo':'lange','już':'schon','potem':'dann, danach','wczoraj':'gestern',
'dzień':'Tag (dzień dobry: guten Tag)','dziękować':'danken (dziękuję: danke)','pan':'Herr; Sie (zu einem Mann)','pani':'Frau; Sie (zu einer Frau)','państwo':'Herrschaften; Sie (Plural)','przepraszać':'sich entschuldigen (przepraszam: Entschuldigung)',
'dawać':'geben','jej':'ihr (von ihr)','mi':'mir','podobać':'gefallen (podobać się)','pomagać':'helfen','prezent':'Geschenk',
'Gdańsk':'Danzig','autobus':'Bus','czwartek':'Donnerstag','jechać':'fahren (jetzt)','jeździć':'fahren (regelmäßig)','kiedy':'wann','niedziela':'Sonntag','pieszo':'zu Fuß','piątek':'Freitag','pociąg':'Zug','poniedziałek':'Montag','rower':'Fahrrad','sobota':'Samstag','tramwaj':'Straßenbahn','weekend':'Wochenende','wtorek':'Dienstag','środa':'Mittwoch',
'codziennie':'jeden Tag','go':'ihn','gotować':'kochen','kto':'wer','pływać':'schwimmen','umieć':'können (gelernt)','wiedzieć':'wissen','że':'dass',
'czerwiec':'Juni','grudzień':'Dezember','kwiecień':'April','lipiec':'Juli','listopad':'November','luty':'Februar','maj':'Mai','marzec':'März','październik':'Oktober','pojutrze':'übermorgen','przyszły':'nächster, kommender','sierpień':'August','styczeń':'Januar','tydzień':'Woche','urlop':'Urlaub','wrzesień':'September','za':'hinter; in (zeitlich); für','zima':'Winter (zimą: im Winter)',
'banan':'Banane','biały':'weiß','butelka':'Flasche','czarny':'schwarz','czerwony':'rot','jajko':'Ei','kilogram':'Kilogramm','kupować':'kaufen','mało':'wenig','pomidor':'Tomate','zielony':'grün','ziemniak':'Kartoffel',
'Berlin':'Berlin','Leo':'Leo (Name)','Anna':'Anna (Name)','Ola':'Ola (Name)',
"nikt":"niemand (nikogo: niemanden)","nic":"nichts","nigdy":"nie, niemals","każdy":"jeder","wszystko":"alles","wszyscy":"alle","wszystek":"all-, ganz","zawsze":"immer","czasem":"manchmal","czasami":"manchmal","jeszcze":"noch","inny":"anderer","sam":"allein, selbst","swój":"eigener (sein/ihr eigenes)","żona":"Ehefrau","mąż":"Ehemann","pokój":"Zimmer","u":"bei","od":"von; seit","przez":"durch; lang (zeitlich)","trzeba":"man muss","można":"man kann, man darf","zrobić":"machen (vollendet)","przeczytać":"(zu Ende) lesen (vollendet)","napisać":"schreiben (vollendet)","zjeść":"(auf)essen (vollendet)","wypić":"austrinken (vollendet)","ugotować":"kochen (vollendet)","kupić":"kaufen (vollendet)","powiedzieć":"sagen (vollendet)","dać":"geben (vollendet)","chodź":"komm!","słuchać":"zuhören","patrzeć":"schauen","czekać":"warten","usiąść":"sich setzen","powoli":"langsam","stół":"Tisch","przed":"vor","za":"hinter; in (zeitlich); für","pod":"unter","nad":"über"}
PF=['prawda','fałsz']
Q={
1:[["Anna jest tutaj.",PF,1],["To jest pies.",PF,0],["Gdzie jest mama?",["tam","tutaj"],0]],
2:[["Mieszkanie jest duże.",PF,1],["Jaki jest pies?",["stary i zmęczony","mały i nowy"],0],["Kawa jest ciepła.",PF,1]],
3:[["Co je tata?",["jabłko","chleb i ser"],0],["Leo teraz czyta.",PF,0],["Mama je jabłko.",PF,1]],
4:[["Co piszę dzisiaj?",["e-mail","książkę"],0],["Mama mówi bardzo dobrze po polsku.",PF,1],["Lubię czytać.",PF,0]],
5:[["Kto ma kota?",["siostra","brat"],0],["Rano piję herbatę.",PF,1],["Co je siostra?",["kanapkę","zupę"],0]],
6:[["Jest mleko.",PF,1],["Dokąd idę?",["do sklepu","do kina"],0],["Herbata jest dla mojego brata.",PF,1]],
7:[["Kim jest siostra?",["lekarką","nauczycielką"],0],["Piję kawę z cytryną.",PF,1],["Mój przyjaciel jest Niemcem.",PF,1]],
8:[["Gdzie mieszka siostra?",["w Krakowie","w Berlinie"],0],["Wieczorem jestem w biurze.",PF,1],["Gdzie jest kawiarnia?",["w parku","w szkole"],0]],
9:[["Mieszkanie rodziców jest małe.",PF,1],["Dlaczego bracia są zmęczeni?",["bo dużo czytają","bo dużo jedzą"],0],["Gdzie są dzieci?",["w parku","w domu"],0]],
10:[["Dlaczego nie mogę iść do kina?",["bo muszę pracować","bo jestem zmęczony"],0],["Siostra może pracować w domu.",PF,0],["Jutro nie mam czasu.",PF,1]],
11:[["Ile lat ma brat?",["dwadzieścia pięć","trzydzieści"],0],["Ile kosztuje kawa?",["dziesięć złotych","pięć złotych"],0],["Mamy dwa psy.",PF,1]],
12:[["Gdzie byłem wczoraj?",["w Warszawie","w Krakowie"],0],["Z kim tam byłem?",["z bratem","z siostrą"],0],["Wieczorem jedliśmy zupę.",PF,1]],
13:[["Pani mówi po niemiecku.",PF,1],["Gdzie mieszka pani?",["w Krakowie","w Berlinie"],0],["Pan mieszka w Berlinie.",PF,0]],
14:[["Co podoba się siostrze?",["Kraków","Berlin"],0],["Komu daję książkę?",["bratu","mamie"],0],["Jest mi ciepło.",PF,1]],
15:[["Jak jadę do pracy w poniedziałek?",["tramwajem","rowerem"],0],["W środę pracuję w biurze.",PF,1],["Kiedy jedziemy do Krakowa?",["w sobotę","w niedzielę"],0]],
16:[["Ola umie gotować.",PF,0],["Znam brata Oli.",PF,1],["Gdzie mieszka Ola?",["w Krakowie","w Berlinie"],0]],
17:[["Gdzie będę w przyszłym tygodniu?",["w Gdańsku","w Berlinie"],0],["Kiedy jedziemy na urlop?",["w lipcu","w grudniu"],0],["Wieczorem nie będę mieć czasu.",PF,1]],
18:[["Ile bananów kupuję?",["pięć","dziesięć"],0],["Jabłka są czerwone.",PF,1],["Potem idę do kawiarni.",PF,0]],
19:[["Kto jest rano w biurze?", ["nikt", "wszyscy"], 0], ["Rano piję herbatę.", ["prawda", "fałsz"], 1], ["Wieczorem wszystko rozumiem.", ["prawda", "fałsz"], 1]],
20:[["Od kiedy brat mieszka w Krakowie?", ["od lipca", "od maja"], 0], ["Brat mieszka sam.", ["prawda", "fałsz"], 1], ["Co można pić w kawiarni?", ["dobrą kawę", "dobre piwo"], 0]],
21:[["Co kupiłem?", ["chleb i ser", "kawę i mleko"], 0], ["Przeczytałem już książkę.", ["prawda", "fałsz"], 1], ["Dla kogo zrobię obiad?", ["dla siostry", "dla brata"], 0]],
22:[["Gdzie chcą usiąść?", ["przed kawiarnią", "za szkołą"], 0], ["Ola pije zimną wodę.", ["prawda", "fałsz"], 1], ["Ola chce herbatę.", ["prawda", "fałsz"], 0]]}
if __name__=='__main__':
    print(json.dumps({'GL':GL,'Q':Q},ensure_ascii=False,separators=(',',':')))
