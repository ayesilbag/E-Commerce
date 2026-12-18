import { Checkbox } from '@/components/ui/checkbox';

type ConsentCheckboxLineProps = {
  id: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  prefix?: string | null;
  linkLabel?: string | null;
  suffix?: string | null;
  onLinkClick?: () => void;
  required?: boolean;
};

const ConsentCheckboxLine = ({
  id,
  checked,
  onCheckedChange,
  prefix,
  linkLabel,
  suffix,
  onLinkClick,
  required = false,
}: ConsentCheckboxLineProps) => {
  if (!linkLabel && !prefix && !suffix) return null;

  return (
    <div className="flex items-start gap-2.5">
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(v) => onCheckedChange(v === true)}
        className="mt-0.5 w-4 h-4 shrink-0"
      />
      <label htmlFor={id} className="text-xs text-muted-foreground leading-relaxed cursor-pointer">
        {prefix && <span>{prefix} </span>}
        {linkLabel && (
          <button
            type="button"
            className="text-primary font-semibold hover:underline"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onLinkClick?.();
            }}
          >
            {linkLabel}
          </button>
        )}
        {suffix && <span> {suffix}</span>}
        {required && <span className="text-destructive ml-0.5">*</span>}
      </label>
    </div>
  );
};

export default ConsentCheckboxLine;
