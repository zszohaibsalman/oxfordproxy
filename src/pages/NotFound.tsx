import { useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { Home, ArrowLeft, Search } from "lucide-react";
import SEOHead from "@/components/shared/SEOHead";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-16">
      <SEOHead
        title="Page Not Found | Oxford Skills Center of Technology"
        description="The page you are looking for could not be found."
        path={location.pathname}
      />
      <div className="text-center max-w-md">
        <div className="text-8xl font-black text-muted-foreground/20 leading-none mb-2 select-none">404</div>
        <h1 className="text-2xl font-bold text-foreground mb-2">Page Not Found</h1>
        <p className="text-muted-foreground text-sm mb-1">
          The page <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">{location.pathname}</code> doesn't exist.
        </p>
        <p className="text-muted-foreground text-sm mb-8">
          It may have been moved, deleted, or the URL may be incorrect.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center justify-center gap-2 px-5 py-2.5 bg-muted text-foreground text-sm font-medium rounded-xl hover:bg-muted/80 transition-colors"
            data-testid="button-go-back"
          >
            <ArrowLeft size={15} />
            Go Back
          </button>
          <button
            onClick={() => navigate('/')}
            className="flex items-center justify-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground text-sm font-medium rounded-xl hover:bg-primary/90 transition-colors"
            data-testid="button-go-home"
          >
            <Home size={15} />
            Return to Home
          </button>
        </div>
        <div className="mt-8 pt-6 border-t border-border">
          <p className="text-xs text-muted-foreground mb-3">Looking for something specific?</p>
          <div className="flex flex-wrap justify-center gap-2 text-xs">
            {[
              { label: "Programs", path: "/programs" },
              { label: "Admissions", path: "/admissions" },
              { label: "Apply Now", path: "/apply" },
              { label: "Support", path: "/support" },
            ].map(link => (
              <button
                key={link.path}
                onClick={() => navigate(link.path)}
                className="px-3 py-1.5 bg-muted rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
              >
                {link.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
