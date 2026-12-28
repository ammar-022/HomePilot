import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Tooltip, Legend, Filler } from 'chart.js';

// Register only the Chart.js parts we use, and apply the dark theme colours globally.
ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Tooltip, Legend, Filler);
ChartJS.defaults.color = '#C4C6C8';
ChartJS.defaults.borderColor = '#383C40';
ChartJS.defaults.font.family = "'Segoe UI', system-ui, sans-serif";

// Muted palette (sage green first, then neutral tones).
export const CHART_COLORS = ['#8BAF86', '#C4C6C8', '#6F8F6B', '#9AA0A6', '#B7CDB3', '#5F6368', '#D9DBDD', '#4E6B4A', '#808589', '#A9C4A5', '#707479'];
