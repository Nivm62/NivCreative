# התקנת ערכת בניית אתרים – פרומפט להרצה מקומית

**איך להריץ:** בטרמינל על ה-MacBook: `cd ~/Projects/NivCreative` (או כל תיקייה), ואז `claude`. הדבק את כל הטקסט שמתחת לקו כהודעה אחת.
ההתקנה נשמרת קבוע ב-`~/.claude` שלך. סשן ענן לא יכול לעשות את זה.

מה בדקתי בסשן הענן ועלול להיות שונה אצלך: Claude Code 2.1.333, Node 22, npm/npx 10.9.9, Git 2.43. ה-CLI `npx skills@latest list -g` עובד. לא בדקתי אף אחד מהמאגרים והפקודות שמתחת, ולכן הפרומפט מורה לאמת כל פקודה לפני הרצה.

---

אתה רץ על המחשב שלי (macOS). הסביבה שלי: עבודה בעברית ו-RTL, וורדפרס + אלמנטור, ופרויקטים NivCreative.com ו-Unitor.co.il. התקן את ערכת הכלים הבאה בפועל, ברמת משתמש (global), ברצף, ותעדכן אותי אחרי כל שלב. אל תשתמש ב-sudo, אל תקנה או תפעיל שירותים בתשלום, ואל תדפיס סודות או טוקנים. אל תשנה שום אתר קיים.

## כללי בטיחות (חובה)
1. לפני כל התקנה: פתח את המאגר הרשמי, בדוק שהבעלים הוא הבעלים הצפוי, וקרא כל hook או סקריפט ש-ההתקנה מוסיפה. אם משהו חשוד או שאין אישור, דלג ודווח.
2. אמת את התחביר העדכני של כל פקודה (`--help` או README) לפני הרצה. אל תמציא שמות של מאגרים, skills או פקודות. אם פקודה שונה ממה שכתוב כאן, השתמש בגרסה המתועדת והודע לי.
3. אל תפעיל hooks אוטומטיים (כמו hook האיכות של Impeccable) בלי להראות לי מה הוא עושה ולקבל אישור.
4. דלג על מה שכבר מותקן ופועל. אל תתקין אותו skill בשתי דרכים.
5. אם התקנה נכשלת, תעד את השגיאה והמשך להתקנה הבאה שאינה תלויה בה.

## שלב 1 – בדיקה וגיבוי
הרץ `claude --version`, `node --version`, `npm --version`, `git --version`, `python3 --version`, `claude mcp list`, `claude plugin list`, `npx skills@latest list -g`.
גבה את `~/.claude/settings.json` ו-`~/.claude.json` ל-`~/.claude/backups/<תאריך>/` לפני שינוי כלשהו. שמור על חיבורי ה-MCP הקיימים של וורדפרס/אלמנטור ועל כל הסיסמאות. אל תדפיס אותם.

## שלבי ההתקנה (לפי הסדר)
2. `claude plugin install frontend-design@claude-plugins-official`
3. `npx skills@latest add emilkowalski/skills -a claude-code -g --skill '*' -y` (קודם `--list` ובדוק את השמות)
4. `npx impeccable install --providers=claude --scope=global` (אמת את האפשרויות. hook האיכות רק באישור)
5. `npx skills@latest add Leonxlnx/taste-skill --skill design-taste-frontend -a claude-code -g -y`
6. `npx skills@latest add Leonxlnx/taste-skill-classics --list`, ואז התקן רק סגנונות יציבים (למשל high-end-visual-design, minimalist-ui). אל תפעיל אוטומטית גרסאות ישנות או ניסיוניות.
7. `npx skills@latest add Leonxlnx/imagegen-skills -a claude-code -g --skill '*' -y` (בדוק אם נדרש ספק תמונות חיצוני. אל תקנה קרדיטים)
8. UI/UX Pro Max: `nextlevelbuilder/ui-ux-pro-max-skill`. קרא את ה-README. העדף plugin רשמי, אחרת `uipro-cli` ברמת משתמש אם נתמך.
9. `npx skills@latest add vercel-labs/agent-skills --list`, ואז התקן את web-design-guidelines, vercel-react-best-practices, vercel-composition-patterns (לפי השמות שנמצאו, `-a claude-code -g -y`)
10. `npx skills@latest add WordPress/agent-skills --list`, ואז `-a claude-code -g --skill '*' -y`
11. `npx skills@latest add anthropics/skills --list`, ואז התקן webapp-testing, skill-creator, mcp-builder
12. Figma: `claude plugin install figma@claude-plugins-official`. אם אין, `claude mcp add --scope user --transport http figma https://mcp.figma.com/mcp`. רק אחת מהשתיים. הדרך אותי דרך ה-OAuth. בלי כתיבה חיצונית בלי אישור.
13. `claude mcp add --scope user --transport stdio playwright -- npx -y @playwright/mcp@latest` (בדיקה בעמוד בטוח בלבד)
14. `claude plugin install context7@claude-plugins-official` (אם אין, לפי התיעוד של Context7)
15. אמת שחיבורי ה-MCP של NivCreative/Unitor נשארו שלמים, בפעולות קריאה בלבד. אל תרשום חיבורים כפולים ואל תמציא כתובות.

## שלב 16 – Skill מותאם `professional-website-builder`
אחרי שהכל מותקן, צור `~/.claude/skills/professional-website-builder/SKILL.md` (גבה אם כבר קיים). הוא מתאם בין הכלים, ולא מפעיל את כולם יחד:
- גילוי ← כיוון ויזואלי (Taste, frontend-design, UI/UX Pro Max) ← מערכת עיצוב (Impeccable, Figma) ← נכסים (ImageGen רק אם יש ספק מורשה, אחרת נכסי הלקוח/SVG/גרדיאנטים; אסור להמציא המלצות, צילומי מסך או סטטיסטיקות) ← פיתוח (WordPress/Vercel לפי הפרויקט; לא לכפות React על וורדפרס) ← אנימציה (Emil Kowalski, עם `prefers-reduced-motion`) ← בדיקות (Playwright + webapp-testing, דסקטופ/טאבלט/מובייל, RTL, נגישות, קונסול) ← ליטוש (Impeccable + web-design-guidelines) ← פריסה בטוחה (גיבוי, טיוטה, אישור לפני החלפת עמוד חי, הוראות חזרה).
- תקנים: עברית ו-RTL כשצריך, mobile-first, WCAG, HTML סמנטי, SEO, תמונות מותאמות, אבטחה, שימוש חוזר ברכיבים.
- כללי וורדפרס/אלמנטור שנלמדו: `css_classes` לקונטיינרים (`_css_classes` לווידג'טים); רק קונטיינר השורש `isInner:false`; CSS של אלמנטור גובר על CSS רגיל; טיוטה לפני פרסום; `DELETE /wp-json/elementor/v1/cache` אחרי כל עדכון.

## שלבים 19–20 – אימות ודוח
הרץ `npx skills@latest list -g`, `claude plugin list`, `claude mcp list`. בדוק שאין כפילויות. הבחן בין "מוגדר", "מאומת" ו"נבדק בפועל". ציין אם צריך להפעיל מחדש את Claude Code. כתוב דוח: מה הותקן, מה דולג, מה נכשל, מה דורש אימות (Figma OAuth ועוד), מיקומי קונפיגורציה וגיבוי, הוראות עדכון, ופיצ'רים בתשלום אופציונליים. סיים בתהליך עבודה מומלץ לבניית אתרים.
