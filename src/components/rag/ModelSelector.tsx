import { Check, ChevronsUpDown, Cpu, Zap, Star, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";

interface Model {
  name: string;
  description?: string;
  type?: string;
  size?: number;
  isInstalled?: boolean;
}

interface ModelSelectorProps {
  currentModel: string;
  models: Model[];
  onModelChange: (model: string) => void;
  disabled?: boolean;
  isLoading?: boolean;
}

function formatSize(bytes: number): string {
  if (!bytes) return "";
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 1) return `${gb.toFixed(1)} GB`;
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(0)} MB`;
}

function getTypeIcon(type?: string) {
  switch (type) {
    case "recommended":
      return <Star className="h-3 w-3 text-yellow-500" />;
    case "quality":
      return <Zap className="h-3 w-3 text-purple-500" />;
    case "fast":
      return <Zap className="h-3 w-3 text-green-500" />;
    case "lightweight":
      return <Cpu className="h-3 w-3 text-blue-500" />;
    default:
      return null;
  }
}

function getTypeBadge(type?: string) {
  switch (type) {
    case "recommended":
      return <Badge variant="secondary" className="text-[10px] px-1 py-0 bg-yellow-100 text-yellow-800">Recommended</Badge>;
    case "quality":
      return <Badge variant="secondary" className="text-[10px] px-1 py-0 bg-purple-100 text-purple-800">Quality</Badge>;
    case "fast":
      return <Badge variant="secondary" className="text-[10px] px-1 py-0 bg-green-100 text-green-800">Fast</Badge>;
    case "lightweight":
      return <Badge variant="secondary" className="text-[10px] px-1 py-0 bg-blue-100 text-blue-800">Light</Badge>;
    default:
      return null;
  }
}

export function ModelSelector({
  currentModel,
  models,
  onModelChange,
  disabled = false,
  isLoading = false,
}: ModelSelectorProps) {
  const [open, setOpen] = useState(false);

  const selectedModel = models.find(m => m.name === currentModel);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled || isLoading}
          className="w-full justify-between text-left font-normal h-9"
        >
          {isLoading ? (
            <div className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Loading...</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 truncate">
              {getTypeIcon(selectedModel?.type)}
              <span className="truncate">{currentModel || "Select model..."}</span>
            </div>
          )}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0 bg-white z-50" align="start">
        <Command>
          <CommandInput placeholder="Search models..." />
          <CommandList>
            <CommandEmpty>No models found.</CommandEmpty>
            <CommandGroup heading="Installed Models">
              {models.map((model) => (
                <CommandItem
                  key={model.name}
                  value={model.name}
                  onSelect={(value) => {
                    onModelChange(value);
                    setOpen(false);
                  }}
                  className="flex items-center justify-between"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <Check
                      className={cn(
                        "h-4 w-4 shrink-0",
                        currentModel === model.name ? "opacity-100" : "opacity-0"
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        {getTypeIcon(model.type)}
                        <span className="truncate font-medium">{model.name}</span>
                      </div>
                      {model.description && (
                        <p className="text-xs text-muted-foreground truncate">
                          {model.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 ml-2">
                    {getTypeBadge(model.type)}
                    {model.size && (
                      <span className="text-xs text-muted-foreground">
                        {formatSize(model.size)}
                      </span>
                    )}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
