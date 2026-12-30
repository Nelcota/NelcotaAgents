import * as React from "react";

import { useIsMobile } from "@/hooks/use-mobile";

const SIDEBAR_COOKIE_NAME = "nelcota_menu";
const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
const SIDEBAR_KEYBOARD_SHORTCUT = "b";

type SidebarContextProps = {
  state: "expanded" | "collapsed";
  open: boolean;
  setOpen: (open: boolean) => void;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  isMobile: boolean;
  toggleSidebar: () => void;
};

const SidebarContext = React.createContext<SidebarContextProps | null>(null);

function useSidebar() {
  const context = React.useContext(SidebarContext);
  if (context === null) {
    throw new Error("useSidebar must be used within a SidebarProvider.");
  }

  return context;
}

function useShortcut(toggleSidebar: () => void) {
  React.useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (
        event.key !== SIDEBAR_KEYBOARD_SHORTCUT ||
        !(event.metaKey || event.ctrlKey) ||
        event.defaultPrevented ||
        event.repeat ||
        (event.target instanceof HTMLElement &&
          event.target.closest("input,textarea,[contenteditable]") !== null)
      ) {
        return;
      }

      event.preventDefault();
      toggleSidebar();
    }

    window.addEventListener("keydown", keydown);

    return () => window.removeEventListener("keydown", keydown);
  }, [toggleSidebar]);
}

function SidebarProvider({
  defaultOpen = true,
  className,
  style,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  defaultOpen?: boolean;
}) {
  const isMobile = useIsMobile();
  const [openMobile, setOpenMobile] = React.useState(false);

  const [open, setExpanded] = React.useState(defaultOpen);
  const setOpen = React.useCallback((next: boolean) => {
    setExpanded(next);
    document.cookie = `${SIDEBAR_COOKIE_NAME}=${next ? "open" : "compact"}; Path=/; SameSite=Lax; max-age=${SIDEBAR_COOKIE_MAX_AGE}`;
  }, []);
  // Helper to toggle the sidebar.
  const toggleSidebar = React.useCallback(() => {
    return isMobile ? setOpenMobile((open) => !open) : setOpen(!open);
  }, [isMobile, open, setOpen]);

  useShortcut(toggleSidebar);

  // We add a state so that we can do data-state="expanded" or "collapsed".
  // This makes it easier to style the sidebar with Tailwind classes.
  const state = open ? "expanded" : "collapsed";

  const contextValue = React.useMemo<SidebarContextProps>(
    () => ({
      state,
      open,
      setOpen,
      isMobile,
      openMobile,
      setOpenMobile,
      toggleSidebar,
    }),
    [state, open, setOpen, isMobile, openMobile, setOpenMobile, toggleSidebar],
  );

  return (
    <SidebarContext.Provider value={contextValue}>
      <div data-slot="sidebar-wrapper" style={style} className={className} {...props}>
        {children}
      </div>
    </SidebarContext.Provider>
  );
}

export { SidebarProvider, useSidebar };
