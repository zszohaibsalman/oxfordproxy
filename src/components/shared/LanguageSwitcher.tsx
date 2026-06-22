import { useEffect, useState } from "react";
import { Globe, Check, ChevronDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

type Lang = { code: string; label: string; native: string };

// Full Google Translate language list (codes match google.translate.TranslateElement).
const LANGUAGES: Lang[] = [
  { code: "en", label: "English", native: "English" },
  { code: "af", label: "Afrikaans", native: "Afrikaans" },
  { code: "sq", label: "Albanian", native: "Shqip" },
  { code: "am", label: "Amharic", native: "አማርኛ" },
  { code: "ar", label: "Arabic", native: "العربية" },
  { code: "hy", label: "Armenian", native: "Հայերեն" },
  { code: "as", label: "Assamese", native: "অসমীয়া" },
  { code: "ay", label: "Aymara", native: "Aymar aru" },
  { code: "az", label: "Azerbaijani", native: "Azərbaycanca" },
  { code: "bm", label: "Bambara", native: "Bamanankan" },
  { code: "eu", label: "Basque", native: "Euskara" },
  { code: "be", label: "Belarusian", native: "Беларуская" },
  { code: "bn", label: "Bengali", native: "বাংলা" },
  { code: "bho", label: "Bhojpuri", native: "भोजपुरी" },
  { code: "bs", label: "Bosnian", native: "Bosanski" },
  { code: "bg", label: "Bulgarian", native: "Български" },
  { code: "ca", label: "Catalan", native: "Català" },
  { code: "ceb", label: "Cebuano", native: "Cebuano" },
  { code: "ny", label: "Chichewa", native: "Chichewa" },
  { code: "zh-CN", label: "Chinese (Simplified)", native: "简体中文" },
  { code: "zh-TW", label: "Chinese (Traditional)", native: "繁體中文" },
  { code: "co", label: "Corsican", native: "Corsu" },
  { code: "hr", label: "Croatian", native: "Hrvatski" },
  { code: "cs", label: "Czech", native: "Čeština" },
  { code: "da", label: "Danish", native: "Dansk" },
  { code: "dv", label: "Dhivehi", native: "ދިވެހި" },
  { code: "doi", label: "Dogri", native: "डोगरी" },
  { code: "nl", label: "Dutch", native: "Nederlands" },
  { code: "eo", label: "Esperanto", native: "Esperanto" },
  { code: "et", label: "Estonian", native: "Eesti" },
  { code: "ee", label: "Ewe", native: "Eʋegbe" },
  { code: "tl", label: "Filipino", native: "Filipino" },
  { code: "fi", label: "Finnish", native: "Suomi" },
  { code: "fr", label: "French", native: "Français" },
  { code: "fy", label: "Frisian", native: "Frysk" },
  { code: "gl", label: "Galician", native: "Galego" },
  { code: "ka", label: "Georgian", native: "ქართული" },
  { code: "de", label: "German", native: "Deutsch" },
  { code: "el", label: "Greek", native: "Ελληνικά" },
  { code: "gn", label: "Guarani", native: "Avañeʼẽ" },
  { code: "gu", label: "Gujarati", native: "ગુજરાતી" },
  { code: "ht", label: "Haitian Creole", native: "Kreyòl Ayisyen" },
  { code: "ha", label: "Hausa", native: "Hausa" },
  { code: "haw", label: "Hawaiian", native: "ʻŌlelo Hawaiʻi" },
  { code: "iw", label: "Hebrew", native: "עברית" },
  { code: "hi", label: "Hindi", native: "हिन्दी" },
  { code: "hmn", label: "Hmong", native: "Hmoob" },
  { code: "hu", label: "Hungarian", native: "Magyar" },
  { code: "is", label: "Icelandic", native: "Íslenska" },
  { code: "ig", label: "Igbo", native: "Igbo" },
  { code: "ilo", label: "Ilocano", native: "Ilokano" },
  { code: "id", label: "Indonesian", native: "Bahasa Indonesia" },
  { code: "ga", label: "Irish", native: "Gaeilge" },
  { code: "it", label: "Italian", native: "Italiano" },
  { code: "ja", label: "Japanese", native: "日本語" },
  { code: "jw", label: "Javanese", native: "Basa Jawa" },
  { code: "kn", label: "Kannada", native: "ಕನ್ನಡ" },
  { code: "kk", label: "Kazakh", native: "Қазақша" },
  { code: "km", label: "Khmer", native: "ខ្មែរ" },
  { code: "rw", label: "Kinyarwanda", native: "Kinyarwanda" },
  { code: "gom", label: "Konkani", native: "कोंकणी" },
  { code: "ko", label: "Korean", native: "한국어" },
  { code: "kri", label: "Krio", native: "Krio" },
  { code: "ku", label: "Kurdish (Kurmanji)", native: "Kurdî" },
  { code: "ckb", label: "Kurdish (Sorani)", native: "کوردی" },
  { code: "ky", label: "Kyrgyz", native: "Кыргызча" },
  { code: "lo", label: "Lao", native: "ລາວ" },
  { code: "la", label: "Latin", native: "Latina" },
  { code: "lv", label: "Latvian", native: "Latviešu" },
  { code: "ln", label: "Lingala", native: "Lingála" },
  { code: "lt", label: "Lithuanian", native: "Lietuvių" },
  { code: "lg", label: "Luganda", native: "Luganda" },
  { code: "lb", label: "Luxembourgish", native: "Lëtzebuergesch" },
  { code: "mk", label: "Macedonian", native: "Македонски" },
  { code: "mai", label: "Maithili", native: "मैथिली" },
  { code: "mg", label: "Malagasy", native: "Malagasy" },
  { code: "ms", label: "Malay", native: "Bahasa Melayu" },
  { code: "ml", label: "Malayalam", native: "മലയാളം" },
  { code: "mt", label: "Maltese", native: "Malti" },
  { code: "mi", label: "Maori", native: "Māori" },
  { code: "mr", label: "Marathi", native: "मराठी" },
  { code: "mni-Mtei", label: "Meiteilon (Manipuri)", native: "ꯃꯩꯇꯩꯂꯣꯟ" },
  { code: "lus", label: "Mizo", native: "Mizo ṭawng" },
  { code: "mn", label: "Mongolian", native: "Монгол" },
  { code: "my", label: "Myanmar (Burmese)", native: "မြန်မာ" },
  { code: "ne", label: "Nepali", native: "नेपाली" },
  { code: "no", label: "Norwegian", native: "Norsk" },
  { code: "or", label: "Odia (Oriya)", native: "ଓଡ଼ିଆ" },
  { code: "om", label: "Oromo", native: "Afaan Oromoo" },
  { code: "ps", label: "Pashto", native: "پښتو" },
  { code: "fa", label: "Persian", native: "فارسی" },
  { code: "pl", label: "Polish", native: "Polski" },
  { code: "pt", label: "Portuguese", native: "Português" },
  { code: "pa", label: "Punjabi", native: "ਪੰਜਾਬੀ" },
  { code: "qu", label: "Quechua", native: "Runa Simi" },
  { code: "ro", label: "Romanian", native: "Română" },
  { code: "ru", label: "Russian", native: "Русский" },
  { code: "sm", label: "Samoan", native: "Gagana Samoa" },
  { code: "sa", label: "Sanskrit", native: "संस्कृतम्" },
  { code: "gd", label: "Scots Gaelic", native: "Gàidhlig" },
  { code: "nso", label: "Sepedi", native: "Sepedi" },
  { code: "sr", label: "Serbian", native: "Српски" },
  { code: "st", label: "Sesotho", native: "Sesotho" },
  { code: "sn", label: "Shona", native: "Shona" },
  { code: "sd", label: "Sindhi", native: "سنڌي" },
  { code: "si", label: "Sinhala", native: "සිංහල" },
  { code: "sk", label: "Slovak", native: "Slovenčina" },
  { code: "sl", label: "Slovenian", native: "Slovenščina" },
  { code: "so", label: "Somali", native: "Soomaali" },
  { code: "es", label: "Spanish", native: "Español" },
  { code: "su", label: "Sundanese", native: "Basa Sunda" },
  { code: "sw", label: "Swahili", native: "Kiswahili" },
  { code: "sv", label: "Swedish", native: "Svenska" },
  { code: "tg", label: "Tajik", native: "Тоҷикӣ" },
  { code: "ta", label: "Tamil", native: "தமிழ்" },
  { code: "tt", label: "Tatar", native: "Татарча" },
  { code: "te", label: "Telugu", native: "తెలుగు" },
  { code: "th", label: "Thai", native: "ไทย" },
  { code: "ti", label: "Tigrinya", native: "ትግርኛ" },
  { code: "ts", label: "Tsonga", native: "Xitsonga" },
  { code: "tr", label: "Turkish", native: "Türkçe" },
  { code: "tk", label: "Turkmen", native: "Türkmençe" },
  { code: "ak", label: "Twi", native: "Twi" },
  { code: "uk", label: "Ukrainian", native: "Українська" },
  { code: "ur", label: "Urdu", native: "اردو" },
  { code: "ug", label: "Uyghur", native: "ئۇيغۇرچە" },
  { code: "uz", label: "Uzbek", native: "Oʻzbekcha" },
  { code: "vi", label: "Vietnamese", native: "Tiếng Việt" },
  { code: "cy", label: "Welsh", native: "Cymraeg" },
  { code: "xh", label: "Xhosa", native: "isiXhosa" },
  { code: "yi", label: "Yiddish", native: "ייִדיש" },
  { code: "yo", label: "Yoruba", native: "Yorùbá" },
  { code: "zu", label: "Zulu", native: "isiZulu" },
];

const shortFor = (code: string) => {
  const base = code.split("-")[0].split("_")[0];
  return base.slice(0, 2).toUpperCase();
};

const STORAGE_KEY = "osct.lang";

declare global {
  interface Window {
    google?: any;
    googleTranslateElementInit?: () => void;
  }
}

let scriptInjected = false;

function injectGoogleTranslate() {
  if (scriptInjected || typeof document === "undefined") return;
  scriptInjected = true;

  if (!document.getElementById("google_translate_element")) {
    const div = document.createElement("div");
    div.id = "google_translate_element";
    div.style.display = "none";
    document.body.appendChild(div);
  }

  if (!document.getElementById("gt-style-overrides")) {
    const style = document.createElement("style");
    style.id = "gt-style-overrides";
    style.innerHTML = `
      .goog-te-banner-frame, .skiptranslate iframe.goog-te-banner-frame { display: none !important; }
      body { top: 0 !important; position: static !important; }
      .goog-te-gadget { font-size: 0 !important; height: 0 !important; overflow: hidden !important; }
      .goog-te-gadget .goog-te-combo { display: none !important; }
      .goog-tooltip, .goog-tooltip:hover, .goog-text-highlight {
        background: none !important; box-shadow: none !important; border: none !important;
      }
    `;
    document.head.appendChild(style);
  }

  window.googleTranslateElementInit = () => {
    try {
      new window.google.translate.TranslateElement(
        {
          pageLanguage: "en",
          includedLanguages: LANGUAGES.map((l) => l.code).join(","),
          autoDisplay: false,
        },
        "google_translate_element"
      );
    } catch (e) {
      console.warn("Google Translate init failed", e);
    }
  };

  const s = document.createElement("script");
  s.src = "//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
  s.async = true;
  document.head.appendChild(s);
}

function setCookie(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/`;
  const host = window.location.hostname;
  document.cookie = `${name}=${value}; path=/; domain=.${host}`;
  const root = host.split(".").slice(-2).join(".");
  if (root && root !== host) {
    document.cookie = `${name}=${value}; path=/; domain=.${root}`;
  }
}

function applyLanguage(code: string) {
  setCookie("googtrans", `/auto/${code}`);

  const trigger = () => {
    const select = document.querySelector<HTMLSelectElement>(".goog-te-combo");
    if (select) {
      select.value = code;
      select.dispatchEvent(new Event("change"));
      return true;
    }
    return false;
  };

  if (code === "en") {
    setCookie("googtrans", "");
    window.location.reload();
    return;
  }

  if (!trigger()) {
    let tries = 0;
    const interval = window.setInterval(() => {
      tries += 1;
      if (trigger() || tries > 20) {
        window.clearInterval(interval);
        if (tries > 20) window.location.reload();
      }
    }, 150);
  }
}

interface Props {
  className?: string;
  compact?: boolean;
  iconOnly?: boolean;
  textOnly?: boolean;
}

export default function LanguageSwitcher({ className = "", compact = false, iconOnly = false, textOnly = false }: Props) {

  const [current, setCurrent] = useState<Lang>(LANGUAGES[0]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    injectGoogleTranslate();
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const found = LANGUAGES.find((l) => l.code === saved);
      if (found) setCurrent(found);
    }
  }, []);

  const handleSelect = (lang: Lang) => {
    setCurrent(lang);
    localStorage.setItem(STORAGE_KEY, lang.code);
    setOpen(false);
    applyLanguage(lang.code);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className={`flex items-center ${textOnly ? 'gap-1 px-2 py-1 rounded-md text-foreground hover:bg-muted font-bold text-xs tracking-wide' : iconOnly ? 'justify-center p-2 rounded-md hover:bg-muted text-foreground' : 'gap-1.5 hover:text-sidebar-accent-foreground'} transition-colors outline-none notranslate touch-manipulation ${className}`}
        translate="no"
        aria-label="Change language"
      >
        {textOnly ? (
          <>
            <span>{shortFor(current.code)}</span>
            <ChevronDown size={12} className="opacity-70" />
          </>
        ) : (
          <>
            <Globe size={iconOnly ? 20 : compact ? 12 : 14} className={iconOnly ? '' : 'text-sidebar-primary'} />
            {!iconOnly && <span className="font-semibold tracking-wide">{shortFor(current.code)}</span>}
          </>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-[calc(100vw-1.5rem)] max-w-xs sm:w-72 p-0 notranslate" translate="no">

        <Command shouldFilter>
          <CommandInput placeholder="Search language…" className="h-10" />
          <CommandList
            className="max-h-[50vh] sm:max-h-[360px] overflow-y-auto [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border [&::-webkit-scrollbar-track]:bg-transparent hover:[&::-webkit-scrollbar-thumb]:bg-muted-foreground/40"
          >
            <CommandEmpty>No language found.</CommandEmpty>
            <CommandGroup heading="Languages">
              {LANGUAGES.map((lang) => (
                <CommandItem
                  key={lang.code}
                  value={`${lang.label} ${lang.native} ${lang.code}`}
                  onSelect={() => handleSelect(lang)}
                  className="flex items-center justify-between cursor-pointer"
                >
                  <span className="text-sm">
                    {lang.label}
                    {lang.label !== lang.native && (
                      <span className="text-muted-foreground"> – {lang.native}</span>
                    )}
                  </span>
                  {current.code === lang.code && <Check size={14} className="text-primary" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
