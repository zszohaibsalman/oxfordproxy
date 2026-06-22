import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";

interface SEOHeadProps {
  title: string;
  description: string;
  path?: string;
  imageUrl?: string;
  imageAlt?: string;
}

const BASE_URL = "https://www.oxfordskillscenter.co.uk";
const DEFAULT_IMAGE = `${BASE_URL}/osct-logo.png`;
const DEFAULT_IMAGE_ALT = "Oxford Skills Center of Technology – Official Logo";

const SEOHead = ({
  title,
  description,
  path,
  imageUrl = DEFAULT_IMAGE,
  imageAlt = DEFAULT_IMAGE_ALT,
}: SEOHeadProps) => {
  const location = useLocation();
  const resolvedPath = path ?? location.pathname;
  const canonicalUrl = `${BASE_URL}${resolvedPath === "/" ? "" : resolvedPath}`;
  const fullTitle = title.includes("Oxford Skills Center")
    ? title
    : `${title} | Oxford Skills Center of Technology`;

  const imageObjectSchema = {
    "@context": "https://schema.org",
    "@type": "ImageObject",
    "url": imageUrl,
    "name": imageAlt,
    "description": description,
    "contentUrl": imageUrl,
    "caption": imageAlt,
    "representativeOfPage": true,
    "publisher": {
      "@type": "EducationalOrganization",
      "name": "Oxford Skills Center of Technology",
      "url": BASE_URL,
      "logo": {
        "@type": "ImageObject",
        "url": `${BASE_URL}/osct-logo.png`
      }
    }
  };

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonicalUrl} />

      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={imageUrl} />
      <meta property="og:image:alt" content={imageAlt} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="Oxford Skills Center of Technology" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={imageUrl} />
      <meta name="twitter:image:alt" content={imageAlt} />

      <script type="application/ld+json">
        {JSON.stringify(imageObjectSchema)}
      </script>
    </Helmet>
  );
};

export default SEOHead;
