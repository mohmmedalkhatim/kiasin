import {
    useEffect,
    useRef,
    useId,
    useCallback,
    useState,
    ReactNode,
    forwardRef,
} from "react";
import { createPortal } from "react-dom";
import clsx from "clsx";
import { twMerge } from "tailwind-merge";
import { IconX } from "@tabler/icons-react";

interface DialogProps {
    open: boolean;
    onClose: () => void;

    title?: string;
    description?: string;

    children: ReactNode;
    footer?: ReactNode;
    widthClass: string;
    closeOnOverlayClick?: boolean;

    overlayClassName?: string;
    panelClassName?: string;
    headerClassName?: string;
    bodyClassName?: string;
}

export const Dialog = forwardRef<HTMLDivElement, DialogProps>(
    (
        {
            open,
            onClose,
            title,
            description,
            children,
            footer,
            closeOnOverlayClick = true,
            widthClass,
            overlayClassName,
            panelClassName,
            headerClassName,
            bodyClassName,
        },
        ref
    ) => {
        const panelRef = useRef<HTMLDivElement | null>(null);
        const lastActiveElement = useRef<HTMLElement | null>(null);
        const onCloseRef = useRef(onClose);
        const titleId = useId();
        const descId = useId();
        const [visible, setVisible] = useState(false);
        const [mounted, setMounted] = useState(false);

        onCloseRef.current = onClose;

        const focusFirstOrPanel = useCallback(() => {
            if (!panelRef.current) return;
            const first = panelRef.current.querySelector<HTMLElement>(
                'input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [autofocus]'
            );
            (first ?? panelRef.current).focus();
        }, []);

        useEffect(() => {
            if (open) {
                setMounted(true);
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => setVisible(true));
                });
            } else {
                setVisible(false);
                const timer = setTimeout(() => setMounted(false), 150);
                return () => clearTimeout(timer);
            }
        }, [open]);

        useEffect(() => {
            if (!open) return;

            lastActiveElement.current = document.activeElement as HTMLElement;
            requestAnimationFrame(focusFirstOrPanel);

            const handleKeyDown = (e: KeyboardEvent) => {
                if (e.key === "Escape") {
                    onCloseRef.current();
                    return;
                }

                if (e.key === "Tab" && panelRef.current) {
                    const focusable = panelRef.current.querySelectorAll<HTMLElement>(
                        'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
                    );
                    if (!focusable.length) return;

                    const first = focusable[0];
                    const last = focusable[focusable.length - 1];

                    if (e.shiftKey && document.activeElement === first) {
                        e.preventDefault();
                        last.focus();
                    } else if (!e.shiftKey && document.activeElement === last) {
                        e.preventDefault();
                        first.focus();
                    }
                }
            };

            const scrollY = window.scrollY;
            document.body.style.position = "fixed";
            document.body.style.top = `-${scrollY}px`;
            document.body.style.left = "0";
            document.body.style.right = "0";
            document.body.style.overflow = "hidden";

            document.addEventListener("keydown", handleKeyDown);

            return () => {
                document.removeEventListener("keydown", handleKeyDown);
                document.body.style.position = "";
                document.body.style.top = "";
                document.body.style.left = "";
                document.body.style.right = "";
                document.body.style.overflow = "";
                window.scrollTo(0, scrollY);
                lastActiveElement.current?.focus();
            };
        }, [open, focusFirstOrPanel]);

        if (!mounted) return null;

        const closeBtn = (
            <button
                onClick={onClose}
                className="p-1.5 rounded-md text-support-500 hover:text-support-200 hover:bg-hover-main transition-colors shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
                aria-label="Close dialog"
            >
                <IconX size={16} />
            </button>
        );

        return createPortal(
            <div
                className={twMerge(
                    clsx(
                        "fixed inset-0 z-[9999] flex items-center justify-center p-4 transition-opacity duration-150",
                        visible ? "opacity-100" : "opacity-0",
                        overlayClassName
                    )
                )}
                style={{ backgroundColor: "rgba(0, 0, 0, 0.6)" }}
                onMouseDown={(e) => {
                    if (e.target === e.currentTarget && closeOnOverlayClick) onClose();
                }}
            >
                <div
                    ref={(node) => {
                        panelRef.current = node;
                        if (typeof ref === "function") ref(node);
                        else if (ref) ref.current = node;
                    }}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby={title ? titleId : undefined}
                    aria-describedby={description ? descId : undefined}
                    tabIndex={-1}
                    className={twMerge(
                        clsx(
                            "bg rounded-lg shadow-lg border border-border-main outline-none",
                            "flex flex-col max-h-[85vh]",
                            "transition-[opacity,transform] duration-150 motion-reduce:transition-none",
                            visible ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-2 scale-[0.98]",
                            widthClass,
                            panelClassName
                        )
                    )}
                >
                    {title || description ? (
                        <div
                            className={twMerge(
                                "border-b border-border-main px-5 py-3.5 flex items-start justify-between gap-3 shrink-0",
                                headerClassName
                            )}
                        >
                            <div className="min-w-0">
                                {title && (
                                    <h2 id={titleId} className="text-sm font-semibold text-support-100 truncate">
                                        {title}
                                    </h2>
                                )}
                                {description && (
                                    <p id={descId} className="text-xs text-support-400 mt-0.5">
                                        {description}
                                    </p>
                                )}
                            </div>
                            {closeBtn}
                        </div>
                    ) : (
                        <div className="flex justify-end px-4 pt-3 shrink-0">
                            {closeBtn}
                        </div>
                    )}

                    <div
                        className={twMerge(
                            "py-4 flex-1 overflow-y-auto overscroll-contain",
                            bodyClassName
                        )}
                    >
                        {children}
                    </div>

                    {footer && (
                        <div className="shrink-0 border-t border-border-main/50 px-5 py-3.5">
                            {footer}
                        </div>
                    )}
                </div>
            </div>,
            document.body
        );
    }
);

Dialog.displayName = "Dialog";
