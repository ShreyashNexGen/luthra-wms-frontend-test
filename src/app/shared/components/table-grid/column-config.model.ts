export interface ColumnConfig<T> {
    key: keyof T | string; // Allows property names or special keys like 'checkbox' or 'actions'
    label: string;         // Column header label
    sortable?: boolean;    // Enable sorting for this column
    width?: string;        // Optional CSS width (e.g., '100px', '20%')
    type?: 'text' | 'template' | 'checkbox' | 'actions'; // Type of content
    actions?: {
      label: string;       // Action name (used for identifying the event)
      icon?: string;       // Optional icon name (Material icons)
      className?: string;  // Optional CSS class (e.g., 'warn' for delete)
    }[];
  }
  