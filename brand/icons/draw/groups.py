"""Where each icon goes on the sheet and in the design system. Every icon is in one group."""
GROUPS = {
    "Arrows": "arrow-up arrow-right arrow-down arrow-left arrow-out chevron-up chevron-right chevron-down chevron-left undo redo swap sort expand shrink",
    "Buttons": "menu more kebab home search zoom-in zoom-out filter sliders settings grid list drag check close plus minus copy clipboard scissors paperclip link share download upload save refresh history print trash scan qr login logout power",
    "People": "user user-add user-check user-search team robot happy wink cool love upset ghost skull crown watch hands-off like dislike care broken-heart",
    "Talking": "mail mail-open inbox send at chat ask quote megaphone rss phone bell languages whatsapp linkedin github",
    "Private": "lock unlock key password shield show hide id-card face-scan cookie",
    "Signs": "info help warning success error ban urgent accessibility target quality trophy medal star bookmark tag flag",
    "Code": "code braces terminal command browser browser-code cursor branch commit merge pull-request bug repairs flask puzzle database server full-stack rocket sparkles",
    "Devices": "laptop laptop-code monitor monitor-code tablet tablet-code mobile mobile-code keyboard mouse chip battery battery-high battery-half battery-low battery-empty battery-charging plug unplugged wifi cloud web",
    "Files and design": "file file-code file-add folder folder-add archive note book books degree glasses idea design by-hand edit brush ruler crop shapes text table",
    "Sound and pictures": "camera image video play pause stop previous next record shuffle repeat volume mute mic mic-off music headphones speaker radio vinyl tv tv-code game dice",
    "Money and work": "money coins piggy-bank card wallet receipt calculator percent chart pie trend-up trend-down cart bag store truck package gift bank building consultant",
    "Trips and time": "pin map compass car plane suitcase hotel calendar clock alarm hourglass sun sleepless rain snow umbrella",
    "Every day": "coffee cutlery pizza burger cake beer ball paw sofa health heartbeat pill second-life drop fire bolt",
}
GROUPS = {title: names.split() for title, names in GROUPS.items()}
