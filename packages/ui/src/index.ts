// Utility
export { cn } from './lib/utils';

// Existing components (preserved)
export * from './components';

// ERP design system primitives — 모든 화면이 이 컴포넌트로 통일
export * from './components/erp';

// shadcn/ui core components
export { Button, buttonVariants, type ButtonProps } from './components/ui/button';
export { Input, type InputProps } from './components/ui/input';
export { DateInput, type DateInputProps } from './components/ui/date-input';
export { Label } from './components/ui/label';
export {
    Select,
    SelectGroup,
    SelectValue,
    SelectTrigger,
    SelectContent,
    SelectLabel,
    SelectItem,
    SelectSeparator,
    SelectScrollUpButton,
    SelectScrollDownButton,
} from './components/ui/select';
export {
    Card,
    CardHeader,
    CardFooter,
    CardTitle,
    CardDescription,
    CardContent,
} from './components/ui/card';
export { Badge, badgeVariants, type BadgeProps } from './components/ui/badge';
export { Separator } from './components/ui/separator';
export { Skeleton } from './components/ui/skeleton';
export { ScrollArea, ScrollBar } from './components/ui/scroll-area';
export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from './components/ui/tooltip';

// Complex components (2차)
export {
    Dialog,
    DialogPortal,
    DialogOverlay,
    DialogClose,
    DialogTrigger,
    DialogContent,
    DialogHeader,
    DialogFooter,
    DialogTitle,
    DialogDescription,
} from './components/ui/dialog';
export {
    AlertDialog,
    AlertDialogPortal,
    AlertDialogOverlay,
    AlertDialogTrigger,
    AlertDialogContent,
    AlertDialogHeader,
    AlertDialogFooter,
    AlertDialogTitle,
    AlertDialogDescription,
    AlertDialogAction,
    AlertDialogCancel,
} from './components/ui/alert-dialog';
export {
    Sheet,
    SheetPortal,
    SheetOverlay,
    SheetTrigger,
    SheetClose,
    SheetContent,
    SheetHeader,
    SheetFooter,
    SheetTitle,
    SheetDescription,
} from './components/ui/sheet';
export { Tabs, TabsList, TabsTrigger, TabsContent } from './components/ui/tabs';
export {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuCheckboxItem,
    DropdownMenuRadioItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuShortcut,
    DropdownMenuGroup,
    DropdownMenuPortal,
    DropdownMenuSub,
    DropdownMenuSubContent,
    DropdownMenuSubTrigger,
    DropdownMenuRadioGroup,
} from './components/ui/dropdown-menu';
export { Popover, PopoverTrigger, PopoverContent, PopoverAnchor } from './components/ui/popover';
export {
    Command,
    CommandDialog,
    CommandInput,
    CommandList,
    CommandEmpty,
    CommandGroup,
    CommandItem,
    CommandShortcut,
    CommandSeparator,
} from './components/ui/command';
export {
    Pagination,
    PaginationContent,
    PaginationEllipsis,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from './components/ui/pagination';
export {
    Table,
    TableHeader,
    TableBody,
    TableFooter,
    TableHead,
    TableRow,
    TableCell,
    TableCaption,
} from './components/ui/table';

// Sidebar
export {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupAction,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarInput,
    SidebarInset,
    SidebarMenu,
    SidebarMenuAction,
    SidebarMenuBadge,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSkeleton,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
    SidebarProvider,
    SidebarRail,
    SidebarSeparator,
    SidebarTrigger,
    useSidebar,
} from './components/ui/sidebar';

// Toast (Sonner)
export { Toaster } from './components/ui/sonner';

// Additional components
export { Progress } from './components/ui/progress';
export { Switch } from './components/ui/switch';
export { Textarea } from './components/ui/textarea';
export { Checkbox } from './components/ui/checkbox';

// Context Menu
export {
    ContextMenu,
    ContextMenuTrigger,
    ContextMenuContent,
    ContextMenuItem,
    ContextMenuCheckboxItem,
    ContextMenuRadioItem,
    ContextMenuLabel,
    ContextMenuSeparator,
    ContextMenuShortcut,
    ContextMenuGroup,
    ContextMenuPortal,
    ContextMenuSub,
    ContextMenuSubContent,
    ContextMenuSubTrigger,
    ContextMenuRadioGroup,
} from './components/ui/context-menu';

// Data Table — D10 §32 표준
export {
    ErpDataTable,
    type ErpDataTableProps,
    type ErpColumnDef,
    type ErpColumnMeta,
    type ContextMenuEntry,
    type ContextMenuItemDef,
    type ContextMenuDivider,
    type BulkAction,
    type UserContext,
} from './components/data-table/erp-data-table';
export {
    type AggregationType,
    type AggregationOption,
    AGGREGATION_OPTIONS,
    computeAggregation,
} from './components/data-table/aggregations';
export { VirtualDataTable } from './components/data-table/virtual-data-table';
export {
    ChangeHistoryPanel,
    type ChangeHistoryPanelProps,
    type HistoryEvent,
} from './components/data-table/change-history-panel';
export { useRealtimeTable } from './components/data-table/use-realtime-table';
