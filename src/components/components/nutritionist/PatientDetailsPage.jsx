import React, {
  useEffect,
  useState,
  useRef,
  useCallback,
  useMemo,
} from "react";
import Select from "react-select";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

// Replace your existing lucide-react imports with this single block
// At the top of PatientDetailsPage.jsx


// --- [CORRECTED] Consolidated lucide-react imports ---
import {
  Utensils, CalendarCheck, Flame, Zap, Wheat, Droplets, Leaf, Drumstick, Apple,
  Sandwich, Salad, Soup, FileDown, MessageSquare, Heart, Sun, Ban, Anchor, AlertTriangle,
  Clock, Video, Building2, Calendar, FileText, CheckCircle2, XCircle, Info, Edit3, Star,
  Sparkles, Plus, Trash2, Copy, RotateCcw, Check, PlusCircle, Pencil, X, Loader2, RefreshCw,
  UploadCloud, FileUp, Scale, TrendingUp, TrendingDown, ArrowUp, ArrowDown, Target, ArrowUpRight
} from "lucide-react";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

// --- [CORRECTED] Complete react-icons/fa imports ---
import {
  FaUser, FaEnvelope, FaVenusMars, FaBirthdayCake, FaFileMedicalAlt, FaCheck,
  FaTimes, FaSave, FaPlus, FaThumbsUp, FaThumbsDown, FaBullseye, FaAllergies,
  FaChevronDown, FaSpinner, FaPencilAlt, FaClock, FaTrashAlt
} from "react-icons/fa";

import {
  getPatientProfile,
  getPatientMeals,
  getDietByPatientId,
  editDiet,
  reviewDietPlan,
  submitFeedbackForML,
  generateDietPlan,
  getAllLabReports,
  createLabReport,
  getPatientMealsByDate,
  getTargetNutrients,
  getDailySummary,
  updateLabReport,
  deleteLabReport,
  updatePatientProfile,
  archiveDietPlan,
  restoreDietPlan,
  getPatientWeightLogs,
  getPatientWaterLogs
} from "../../../api/nutritionistApi";
import { getPatientAppointmentHistory } from "../../../api/appointmentApi";
import AppointmentDetailModal from "../appointments/AppointmentDetailModal";
import {
  PROFILE_STRUCTURE_TEMPLATE, goals, activityLevels, dietTypeOptions, themedSelectStyles, allergyOptions,        // <-- ADD THIS
  medicalConditions,
} from "./ProfileContent";
import { motion, AnimatePresence } from "framer-motion";
import NutriNavbar from "./NutriNavbar";
import QuickTools from "./QuickTools";
import FloatingQuickToolbox from "./FloatingQuickToolbox";
import BackButton from "./BackButton";
import PatientLabVisuals from "./PatientLabVisuals";


// --- Canonical meal slot order map & ranking helper ---
export const MEAL_SLOT_ORDER_MAP = {
  "early morning": 1,
  "early-morning": 1,
  "early_morning": 1,
  "breakfast": 2,
  "mid morning": 3,
  "mid-morning": 3,
  "mid_morning": 3,
  "mid morning snack": 3,
  "mid-morning-snack": 3,
  "mid_morning_snack": 3,
  "morning snack": 3,
  "lunch": 4,
  "afternoon snack": 5,
  "afternoon-snack": 5,
  "afternoon_snack": 5,
  "evening snack": 5,
  "evening-snack": 5,
  "evening_snack": 5,
  "snack": 5,
  "snacks": 5,
  "dinner": 6,
  "bedtime": 7,
  "bed time": 7,
  "bed-time": 7,
  "post dinner": 7,
  "post-dinner": 7,
};

export const getMealSlotRank = (slot = "") => {
  if (!slot) return 99;
  const s = String(slot).toLowerCase().trim();
  if (MEAL_SLOT_ORDER_MAP[s]) return MEAL_SLOT_ORDER_MAP[s];
  const cleaned = s.replace(/[^a-z0-9]/g, " ").replace(/\s+/g, " ").trim();
  if (MEAL_SLOT_ORDER_MAP[cleaned]) return MEAL_SLOT_ORDER_MAP[cleaned];
  if (cleaned.includes("early")) return 1;
  if (cleaned.includes("breakfast")) return 2;
  if (cleaned.includes("mid") || (cleaned.includes("morn") && cleaned.includes("snack"))) return 3;
  if (cleaned.includes("lunch")) return 4;
  if (cleaned.includes("afternoon") || cleaned.includes("evening") || cleaned.includes("snack")) return 5;
  if (cleaned.includes("dinner")) return 6;
  if (cleaned.includes("bed") || cleaned.includes("night") || cleaned.includes("post dinner")) return 7;
  return 99;
};

// --- All sub-components remain unchanged ---
const PulsingDotsLoader = ({ text = "Loading Patient Details..." }) => (
  <div className="flex flex-col items-center justify-center gap-6">
    <div className="flex items-center justify-center gap-3">
      <motion.div
        className="w-4 h-4 bg-[var(--color-primary)] rounded-full"
        animate={{ scale: [1, 1.5, 1], opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 1, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="w-4 h-4 bg-[var(--color-accent-2-text)] rounded-full"
        animate={{ scale: [1, 1.5, 1], opacity: [0.7, 1, 0.7] }}
        transition={{
          duration: 1,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 0.2,
        }}
      />
      <motion.div
        className="w-4 h-4 bg-[var(--color-accent-3-text)] rounded-full"
        animate={{ scale: [1, 1.5, 1], opacity: [0.7, 1, 0.7] }}
        transition={{
          duration: 1,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 0.4,
        }}
      />
    </div>
    <p className="text-lg text-[var(--color-text-default)] font-[var(--font-secondary)] tracking-wide">
      {text}
    </p>
  </div>
);

const ContentCard = ({ children, className = "" }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4, ease: "easeOut" }}
    className={`bg-[var(--color-bg-app)] border-2 border-[var(--color-border-default)] p-4 sm:p-6 rounded-xl transition-all duration-300 hover:shadow-lg hover:-translate-y-1 ${className}`}
  >
    {children}
  </motion.div>
);

const MEAL_TYPE_API_MAPPING = {
  "early morning": "Early-Morning",
  "breakfast": "Breakfast",
  "mid morning snack": "Mid-Morning Snack",
  "lunch": "Lunch", // It's good practice to include all possible meals
  "afternoon snack": "Afternoon Snack",
  "dinner": "Dinner",
  "bedtime": "Bedtime",
};

const LAB_REPORT_FIELDS_DEF = [
  {
    category: "Physical Measurements",
    fields: [
      { key: "weight_kg", label: "Weight", unit: "kg", placeholder: "e.g. 70.5" },
      { key: "height_cm", label: "Height", unit: "cm", placeholder: "e.g. 175" },
      { key: "waist_circumference_cm", label: "Waist Circumference", unit: "cm", placeholder: "e.g. 82" },
    ],
  },
  {
    category: "Blood Pressure",
    fields: [
      { key: "blood_pressure_systolic", label: "Systolic BP", unit: "mmHg", placeholder: "e.g. 120" },
      { key: "blood_pressure_diastolic", label: "Diastolic BP", unit: "mmHg", placeholder: "e.g. 80" },
    ],
  },
  {
    category: "Blood Sugar Panel",
    fields: [
      { key: "fasting_blood_sugar", label: "Fasting Blood Sugar", unit: "mg/dL", placeholder: "e.g. 95" },
      { key: "postprandial_sugar", label: "Postprandial Sugar", unit: "mg/dL", placeholder: "e.g. 140" },
      { key: "hba1c", label: "HbA1c", unit: "%", placeholder: "e.g. 5.4" },
    ],
  },
  {
    category: "Lipid Profile",
    fields: [
      { key: "ldl_cholesterol", label: "LDL Cholesterol", unit: "mg/dL", placeholder: "e.g. 100" },
      { key: "hdl_cholesterol", label: "HDL Cholesterol", unit: "mg/dL", placeholder: "e.g. 50" },
      { key: "triglycerides", label: "Triglycerides", unit: "mg/dL", placeholder: "e.g. 150" },
    ],
  },
  {
    category: "Kidney & Liver Function",
    fields: [
      { key: "creatinine", label: "Serum Creatinine", unit: "mg/dL", placeholder: "e.g. 0.9" },
      { key: "urea", label: "Blood Urea", unit: "mg/dL", placeholder: "e.g. 20" },
      { key: "uric_acid", label: "Uric Acid", unit: "mg/dL", placeholder: "e.g. 5.5" },
      { key: "alt", label: "ALT / SGPT", unit: "U/L", placeholder: "e.g. 25" },
      { key: "ast", label: "AST / SGOT", unit: "U/L", placeholder: "e.g. 22" },
    ],
  },
  {
    category: "Vitamins & Thyroid",
    fields: [
      { key: "vitamin_d3", label: "Vitamin D3", unit: "ng/mL", placeholder: "e.g. 35" },
      { key: "vitamin_b12", label: "Vitamin B12", unit: "pg/mL", placeholder: "e.g. 450" },
      { key: "tsh", label: "TSH", unit: "µIU/mL", placeholder: "e.g. 2.1" },
    ],
  },
  {
    category: "Inflammation Markers",
    fields: [
      { key: "crp", label: "CRP", unit: "mg/L", placeholder: "e.g. 1.2" },
      { key: "esr", label: "ESR", unit: "mm/hr", placeholder: "e.g. 10" },
    ],
  },
];

const LAB_FIELD_META = {};
LAB_REPORT_FIELDS_DEF.forEach((cat) => {
  cat.fields.forEach((f) => {
    LAB_FIELD_META[f.key] = f;
  });
});

const PatientDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [targetNutrients, setTargetNutrients] = useState(null);
  const [activeTab, setActiveTab] = useState("profile");
  const [meals, setMeals] = useState([]);
  const [diets, setDiets] = useState([]);
  const [comment, setComment] = useState("");
  const [feedback, setFeedback] = useState("");
  const [editStates, setEditStates] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMeals, setIsLoadingMeals] = useState(false);
  const [isLoadingAppointments, setIsLoadingAppointments] = useState(false);
  const [isLoadingWeightLogs, setIsLoadingWeightLogs] = useState(false);
  const [isLoadingReportsHistory, setIsLoadingReportsHistory] = useState(false);
  const [allDietPlans, setAllDietPlans] = useState([]);
  const [selectedPlanId, setSelectedPlanId] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [underlineStyle, setUnderlineStyle] = useState({});
  const tabRefs = useRef([]);
  const [activeDayPerDiet, setActiveDayPerDiet] = useState({});
  const [planOptions, setPlanOptions] = useState([]);
  const [editingDay, setEditingDay] = useState(null);
  const [toolboxOpen, setToolboxOpen] = useState(false);
  const [toolboxTab, setToolboxTab] = useState("chat");
  const [toolboxMinimized, setToolboxMinimized] = useState(false);
  const [targetMealsModal, setTargetMealsModal] = useState(null);

  const handleOpenAssistant = () => {
    setToolboxTab("assistant");
    setToolboxOpen(true);
    setToolboxMinimized(false);
  };

  const handleOpenNutritionSearch = () => {
    setToolboxTab("nutrition");
    setToolboxOpen(true);
    setToolboxMinimized(false);
  };

  const handleOpenQuickChat = () => {
    setToolboxTab("chat");
    setToolboxOpen(true);
    setToolboxMinimized(false);
  };
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editableProfile, setEditableProfile] = useState(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Water logs state for nutritionist
  const [patientWaterLogs, setPatientWaterLogs] = useState([]);
  const [filteredWaterLogs, setFilteredWaterLogs] = useState([]);
  const [waterDateFilter, setWaterDateFilter] = useState("");
  const [loadingWaterLogs, setLoadingWaterLogs] = useState(false);

  const fetchWaterLogsForPatient = async (dateParam) => {
    setLoadingWaterLogs(true);
    try {
      const params = {};
      const targetDate = dateParam !== undefined ? dateParam : waterDateFilter;
      if (targetDate) params.date = targetDate;
      const res = await getPatientWaterLogs(id, params);
      const list = Array.isArray(res?.data?.results)
        ? res.data.results
        : (Array.isArray(res?.data) ? res.data : []);
      const sorted = [...list].sort((a, b) => new Date(b.date) - new Date(a.date));
      setPatientWaterLogs(sorted);
    } catch (err) {
      console.error("Failed to fetch patient water logs:", err);
      toast.error("Could not load water logs.");
    } finally {
      setLoadingWaterLogs(false);
    }
  };

  const dailyRecommendedWaterMl = targetNutrients?.water?.recommended_ml || 2500;

  const filteredWaterLogsList = useMemo(() => {
    if (!waterDateFilter) return patientWaterLogs;
    return patientWaterLogs.filter((log) => log.date === waterDateFilter);
  }, [patientWaterLogs, waterDateFilter]);

  const dailyWaterSummaries = useMemo(() => {
    const groups = {};
    const sourceLogs = waterDateFilter ? filteredWaterLogsList : patientWaterLogs;
    sourceLogs.forEach((log) => {
      const d = log.date;
      if (!groups[d]) groups[d] = { date: d, total_ml: 0, logs: [] };
      groups[d].total_ml += (parseFloat(log.amount_ml) || 0);
      groups[d].logs.push(log);
    });
    return Object.values(groups).sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [patientWaterLogs, waterDateFilter, filteredWaterLogsList]);

  const latestDayWater = useMemo(() => {
    if (dailyWaterSummaries.length === 0) return null;
    return dailyWaterSummaries[0];
  }, [dailyWaterSummaries]);

  const averageWaterMl = useMemo(() => {
    if (dailyWaterSummaries.length === 0) return 0;
    const recent = dailyWaterSummaries.slice(0, 7);
    const sum = recent.reduce((acc, curr) => acc + curr.total_ml, 0);
    return Math.round(sum / recent.length);
  }, [dailyWaterSummaries]);

  // Weight logs state for nutritionist
  const [patientWeightLogs, setPatientWeightLogs] = useState([]);
  const [weightDateFilter, setWeightDateFilter] = useState("");
  const [loadingWeightLogs, setLoadingWeightLogs] = useState(false);

  const fetchWeightLogsForPatient = async (dateParam) => {
    setLoadingWeightLogs(true);
    try {
      const params = {};
      const targetDate = dateParam !== undefined ? dateParam : weightDateFilter;
      if (targetDate) params.date = targetDate;
      const res = await getPatientWeightLogs(id, params);
      const list = Array.isArray(res?.data?.results)
        ? res.data.results
        : (Array.isArray(res?.data) ? res.data : []);
      const sorted = [...list].sort((a, b) => new Date(b.date) - new Date(a.date));
      setPatientWeightLogs(sorted);
    } catch (err) {
      console.error("Failed to fetch patient weight logs:", err);
      toast.error("Could not load weight logs.");
    } finally {
      setLoadingWeightLogs(false);
    }
  };

  const filteredWeightLogs = useMemo(() => {
    if (!weightDateFilter) return patientWeightLogs;
    return patientWeightLogs.filter((log) => log.date === weightDateFilter);
  }, [patientWeightLogs, weightDateFilter]);

  const currentWeight = useMemo(() => {
    if (patientWeightLogs.length > 0) return parseFloat(patientWeightLogs[0].weight_kg);
    if (profile?.weight_kg) return parseFloat(profile.weight_kg);
    return null;
  }, [patientWeightLogs, profile]);

  const startingWeight = useMemo(() => {
    if (patientWeightLogs.length > 0) {
      return parseFloat(patientWeightLogs[patientWeightLogs.length - 1].weight_kg);
    }
    return currentWeight;
  }, [patientWeightLogs, currentWeight]);

  const netChange = useMemo(() => {
    if (currentWeight != null && startingWeight != null) {
      return currentWeight - startingWeight;
    }
    return 0;
  }, [currentWeight, startingWeight]);

  const chartWeightData = useMemo(() => {
    return [...patientWeightLogs]
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .map((log) => ({
        date: new Date(log.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        weight: parseFloat(log.weight_kg),
      }));
  }, [patientWeightLogs]);

  const calculatedBmi = useMemo(() => {
    if (currentWeight && profile?.height_cm) {
      const heightM = profile.height_cm / 100;
      return (currentWeight / (heightM * heightM)).toFixed(1);
    }
    return null;
  }, [currentWeight, profile]);

  const [isEditingReport, setIsEditingReport] = useState(false);
  const [editableReport, setEditableReport] = useState(null);
  const [isSavingReport, setIsSavingReport] = useState(false);

  // Diet plan generation date selection state & helpers
  const getLocalDateStr = useCallback((offsetDays = 0) => {
    const d = new Date();
    if (offsetDays !== 0) {
      d.setDate(d.getDate() + offsetDays);
    }
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }, []);

  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [selectedStartDate, setSelectedStartDate] = useState(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  });

  // States for Meal Log tab
  const [filteredMeals, setFilteredMeals] = useState([]);
  const [selectedMealDate, setSelectedMealDate] = useState("");
  const [mealCurrentPage, setMealCurrentPage] = useState(1);
  const mealsPerPage = 5;
  const [activeLogDate, setActiveLogDate] = useState(null);
  const [isSearchingMeals, setIsSearchingMeals] = useState(false);
  const [dailySummaries, setDailySummaries] = useState({});
  const [loadingSummaries, setLoadingSummaries] = useState({});

  // States for Lab Reports tab
  const [allLabReportsHistory, setAllLabReportsHistory] = useState([]);
  const [selectedReportId, setSelectedReportId] = useState("");
  const [labReports, setLabReports] = useState([]);
  const [loadingReport, setLoadingReport] = useState(false);
  const [isAddReportModalOpen, setIsAddReportModalOpen] = useState(false);
  const [newReportDate, setNewReportDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [newReportFile, setNewReportFile] = useState(null);
  const [newReportBiomarkers, setNewReportBiomarkers] = useState({});
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [editReportFile, setEditReportFile] = useState(null);

  // States for Appointments & History tab
  const [patientAppointments, setPatientAppointments] = useState([]);
  const [loadingAppointments, setLoadingAppointments] = useState(false);
  const [selectedApptDetailId, setSelectedApptDetailId] = useState(null);

  const fetchAppointments = useCallback(async () => {
    if (!id) return;
    setLoadingAppointments(true);
    try {
      const res = await getPatientAppointmentHistory(id);
      const list = Array.isArray(res.data) ? res.data : res.data?.results || [];
      setPatientAppointments(list);
    } catch (err) {
      console.error("Failed to load patient appointments:", err);
    } finally {
      setLoadingAppointments(false);
    }
  }, [id]);
  const [isDisablingPlan, setIsDisablingPlan] = useState(null);
  const [isEnablingPlan, setIsEnablingPlan] = useState(null);
  const [dietAccess, setDietAccess] = useState({ allowed: true, reason: null });

  // --- [CORRECTED] Sorting constant matching the backend model ---
  // --- [CORRECTED] Sorting constant matching the backend model ---
  const DIET_PLAN_MEAL_ORDER = [
    "Early Morning",
    "Breakfast",
    "Mid Morning Snack",
    "Lunch",
    "Afternoon Snack",
    "Dinner",
    "Bedtime",
  ];

  const MANDATORY_PROFILE_FIELDS = [
    'full_name',
    'date_of_birth',
    'gender',
    'height_cm',
    'weight_kg',
    'activity_level',
    'goal',
    'diet_type',
    'allergies'
  ];

  // [UPDATED] Check for profile completion (This is the new hard requirement for the button)
  const isProfileComplete = useMemo(() => {
    // First, handle the initial loading/error/placeholder states.
    if (!profile || profile.full_name === "New Patient (Profile Incomplete)" || profile.full_name === "Error Loading Patient") {
      return false;
    }

    // Now, check if every mandatory field has a valid, non-empty value.
    return MANDATORY_PROFILE_FIELDS.every(field => {
      const value = profile[field];
      // For numbers, we must allow 0. `!= null` checks for both null and undefined.
      if (typeof value === 'number') {
        return value != null;
      }
      // For strings and other types, a simple truthy check is fine (e.g., an empty string is falsy).
      return !!value;
    });
  }, [profile]);

  // [NEW] A separate check to see if lab reports exist (This will be used for showing messages)
  const hasLabReports = useMemo(() => {
    return (labReports && labReports.length > 0) || (allLabReportsHistory && allLabReportsHistory.length > 0);
  }, [labReports, allLabReportsHistory]);

  // --- [NEW] LLM-Powered & Editable AI Suggestions System ---
  const [aiSuggestions, setAiSuggestions] = useState([]);
  const [copiedSuggestionKey, setCopiedSuggestionKey] = useState(null);
  const [suggestionModal, setSuggestionModal] = useState({
    isOpen: false,
    isNew: false,
    index: null,
    form: {
      title: "",
      category: "Dietary Strategy",
      description: "",
    },
  });

  // Helper to construct clinical fallback suggestions based on profile & labs (Foods to Avoid, Foods to Follow, Exercise, Lifestyle)
  const getSmartFallbackSuggestions = useCallback((prof, rep) => {
    if (!prof) return [];
    const list = [];

    // 1. Foods to Avoid / Restrict
    const isHighSugar = prof.is_diabetic || (rep && (rep.hba1c > 6.5 || rep.fasting_blood_sugar > 125));
    const isHighCardio = prof.is_hypertensive || (rep && (rep.ldl_cholesterol > 130 || rep.triglycerides > 150));
    const isHighUric = rep && rep.uric_acid > 6.5;

    let avoidTitle = "Limit Refined Carbs & Sugars";
    let avoidDesc = "Avoid refined flour, sugary beverages, deep-fried items, and high-glycemic snacks to keep insulin levels steady.";
    if (isHighSugar && isHighCardio) {
      avoidTitle = "Strictly Avoid Sugars & Excess Sodium";
      avoidDesc = "Eliminate direct sweets, refined flours, processed meats, and keep table salt < 1 tsp/day to manage blood glucose and pressure.";
    } else if (isHighSugar) {
      avoidTitle = "Avoid Simple Sugars & High-GI Foods";
      avoidDesc = "Strictly avoid table sugar, sweetened beverages, white bread, and refined confectionery to maintain glycemic control.";
    } else if (isHighUric) {
      avoidTitle = "Restrict High-Purine Foods & Red Meat";
      avoidDesc = "Avoid organ meats, red meat, shellfish, beer, and high-fructose corn syrup to lower uric acid levels.";
    } else if (isHighCardio) {
      avoidTitle = "Restrict Trans-Fats & High-Sodium Foods";
      avoidDesc = "Avoid deep-fried snacks, hydrogenated fats, excess cheese, and processed foods with high sodium content.";
    }

    list.push({
      id: "sug_avoid",
      key: "avoid",
      iconType: "Ban",
      category: "Foods to Avoid",
      title: avoidTitle,
      description: avoidDesc,
    });

    // 2. Foods to Follow & Prioritize
    const isVeg = prof.diet_type?.toLowerCase().includes("veg");
    let followTitle = "Prioritize Lean Protein & Whole Grains";
    let followDesc = isVeg
      ? "Incorporate paneer, lentils/sprouts, tofu, millets, oats, and green leafy vegetables in each main meal."
      : "Incorporate skinless chicken breast, eggs, fish, lentils, millets, and fiber-rich cruciferous vegetables in daily meals.";

    list.push({
      id: "sug_follow",
      key: "follow",
      iconType: "Leaf",
      category: "Foods to Follow",
      title: followTitle,
      description: followDesc,
    });

    // 3. Exercise & Physical Activity
    const goal = prof.goal || "Maintain Weight";
    const activity = prof.activity_level || "Sedentary";
    let exerciseTitle = "Daily 30–45 Min Cardio & Steps";
    let exerciseDesc = "Aim for 8,000–10,000 daily steps along with 30 minutes of brisk walking or moderate cycling 5 days a week.";

    if (goal === "Lose Weight") {
      exerciseTitle = "Cardio + Caloric Burn Circuit";
      exerciseDesc = "Engage in 35–45 minutes of brisk walking/jogging 5 days/week plus 2 days of bodyweight resistance training.";
    } else if (goal === "Build Muscle") {
      exerciseTitle = "Progressive Resistance Training";
      exerciseDesc = "Perform 45 minutes of hypertrophy-focused weight training 4–5 days/week targeting major muscle groups with adequate rest.";
    } else if (activity === "Sedentary") {
      exerciseTitle = "Low-Impact Daily Movement";
      exerciseDesc = "Start with 25–30 minutes of continuous brisk walking daily and take 5-minute movement breaks every hour.";
    }

    list.push({
      id: "sug_exercise",
      key: "exercise",
      iconType: "Flame",
      category: "Exercise & Activity",
      title: exerciseTitle,
      description: exerciseDesc,
    });

    // 4. Lifestyle & Hydration
    let lifeTitle = "Structured Hydration & Sleep Rhythm";
    let lifeDesc = "Drink 2.5–3.0 liters of water daily, maintain regular meal timings, and get 7–8 hours of restorative sleep.";

    if (rep && (rep.vitamin_d3 < 25 || rep.vitamin_b12 < 250)) {
      lifeTitle = "Hydration, Sun Exposure & Recovery";
      lifeDesc = "Maintain 3L daily hydration, take 15–20 minutes of morning sunlight for Vitamin D3, and ensure consistent meal timings.";
    }

    list.push({
      id: "sug_lifestyle",
      key: "lifestyle",
      iconType: "Droplets",
      category: "Lifestyle & Hydration",
      title: lifeTitle,
      description: lifeDesc,
    });

    return list;
  }, []);

  // Initialize / sync suggestions from current diet plan or smart synthesis
  useEffect(() => {
    const currentPlan = diets?.[0];
    if (currentPlan) {
      const planSuggestions = currentPlan.meals?.suggestions || currentPlan.original_ai_plan?.suggestions;
      if (Array.isArray(planSuggestions) && planSuggestions.length > 0) {
        setAiSuggestions(planSuggestions);
        return;
      }
    }
    if (id) {
      const storageKey = `trackintake_ai_suggestions_${id}`;
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length >= 4) {
            setAiSuggestions(parsed);
            return;
          }
        } catch {
          // continue
        }
      }
    }
    // If not saved or less than 4, generate initial smart 4 suggestions
    if (profile && profile.full_name) {
      const initialList = getSmartFallbackSuggestions(profile, labReports?.[0]);
      setAiSuggestions(initialList);
    }
  }, [diets, id, profile, labReports, getSmartFallbackSuggestions]);

  // Persist suggestions on change (locally & to active backend diet plan)
  const updateSuggestions = async (newList) => {
    setAiSuggestions(newList);
    if (id) {
      localStorage.setItem(`trackintake_ai_suggestions_${id}`, JSON.stringify(newList));
    }
    const currentPlanId = diets?.[0]?.id;
    if (currentPlanId) {
      try {
        await editDiet(currentPlanId, { suggestions: newList });
        setDiets((prev) =>
          prev.map((d) =>
            d.id === currentPlanId
              ? { ...d, meals: { ...(d.meals || {}), suggestions: newList } }
              : d
          )
        );
      } catch (err) {
        console.warn("Could not sync suggestions to backend plan:", err);
      }
    }
  };

  const handleResetSuggestions = async () => {
    if (!window.confirm("Reset suggestions to original AI clinical recommendations?")) {
      return;
    }
    if (id) {
      localStorage.removeItem(`trackintake_ai_suggestions_${id}`);
    }
    const currentPlan = diets?.[0];
    const originalSugs = currentPlan?.original_ai_plan?.suggestions;
    let freshList = [];
    if (Array.isArray(originalSugs) && originalSugs.length > 0) {
      freshList = originalSugs;
    } else if (profile && profile.full_name) {
      freshList = getSmartFallbackSuggestions(profile, labReports?.[0]);
    }
    updateSuggestions(freshList);
    toast.success("Suggestions reset to defaults!");
  };

  const handleOpenAddSuggestion = () => {
    setSuggestionModal({
      isOpen: true,
      isNew: true,
      index: null,
      form: {
        title: "",
        category: "Foods to Avoid",
        description: "",
      },
    });
  };

  const handleOpenEditSuggestion = (card, idx) => {
    setSuggestionModal({
      isOpen: true,
      isNew: false,
      index: idx,
      form: {
        title: card.title || "",
        category: card.category || "Clinical Strategy",
        description: card.description || "",
      },
    });
  };

  const handleSaveSuggestionModal = (e) => {
    e?.preventDefault();
    const { title, category, description } = suggestionModal.form;
    if (!title.trim() || !description.trim()) {
      toast.error("Please enter both a title and clinical description.");
      return;
    }

    if (suggestionModal.isNew) {
      const newCard = {
        id: `sug_${Date.now()}`,
        key: `custom_${Date.now()}`,
        title: title.trim(),
        category: category.trim() || "Clinical Strategy",
        description: description.trim(),
      };
      updateSuggestions([...aiSuggestions, newCard]);
      toast.success("Custom clinical suggestion added!");
    } else {
      const updated = [...aiSuggestions];
      if (suggestionModal.index !== null && updated[suggestionModal.index]) {
        updated[suggestionModal.index] = {
          ...updated[suggestionModal.index],
          title: title.trim(),
          category: category.trim() || "Clinical Strategy",
          description: description.trim(),
        };
        updateSuggestions(updated);
        toast.success("Suggestion updated successfully!");
      }
    }
    setSuggestionModal({
      isOpen: false,
      isNew: false,
      index: null,
      form: { title: "", category: "Dietary Strategy", description: "" },
    });
  };

  const handleDeleteSuggestion = (idxToDelete) => {
    const filtered = aiSuggestions.filter((_, i) => i !== idxToDelete);
    updateSuggestions(filtered);
    toast.success("Suggestion removed.");
  };

  const handleCopySuggestionText = (card) => {
    const textToCopy = `📌 ${card.title} (${card.category || "Recommendation"})\n${card.description}`;
    navigator.clipboard.writeText(textToCopy);
    setCopiedSuggestionKey(card.id || card.key);
    toast.success("Suggestion copied to clipboard!");
    setTimeout(() => setCopiedSuggestionKey(null), 2000);
  };

  // --- Automatic Intelligent Icon Resolver based on Clinical Logic & Keywords ---
  const renderSuggestionIcon = (card) => {
    let text = "";
    if (typeof card === "object" && card !== null) {
      text = `${card.category || ""} ${card.title || ""} ${card.description || ""} ${card.key || ""} ${card.iconType || ""}`.toLowerCase();
    } else {
      text = String(card || "").toLowerCase();
    }

    // 1. Diabetes / Glycemic / Insulin / Sugar / Fiber / Carbs / Millets / Plant
    if (/glycemic|diabetes|sugar|glucose|insulin|hba1c|fiber|low-gi|carb|millet|oats|vegetable|metabolic|plant|leaf/.test(text)) {
      return (
        <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shadow-2xs">
          <Leaf className="w-5 h-5" />
        </div>
      );
    }

    // 2. Cardiovascular / Heart / Blood Pressure / Lipids / Cholesterol / Triglycerides / Sodium / Omega
    if (/cardio|heart|lipid|cholesterol|ldl|hdl|triglyceride|blood pressure|hypertens|sodium|salt|omega|vascular|circulation/.test(text)) {
      return (
        <div className="p-2 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 shadow-2xs">
          <Heart className="w-5 h-5" />
        </div>
      );
    }

    // 3. Muscle / Hypertrophy / Athletic / Anabolic / Flame / Energy / Workout
    if (/muscle|hypertrophy|anabolic|workout|training|energy balance|metabolism|flame|burn|exercise/.test(text)) {
      return (
        <div className="p-2 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20 shadow-2xs">
          <Flame className="w-5 h-5" />
        </div>
      );
    }

    // 4. Weight Goal / Target / Macros / Protein / Calorie Deficit / Satiety
    if (/weight|target|goal|deficit|calorie|protein|macro|satiety|lose weight|gain weight|bmi/.test(text)) {
      return (
        <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 shadow-2xs">
          <FaBullseye className="w-5 h-5" />
        </div>
      );
    }

    // 5. Iron / Hemoglobin / Hematology / Anemia / Blood / Anchor
    if (/iron|hemoglobin|anemia|hematology|anchor|ferritin|blood/.test(text)) {
      return (
        <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 shadow-2xs">
          <Anchor className="w-5 h-5" />
        </div>
      );
    }

    // 6. Vitamins / Minerals / Sun / D3 / B12 / Fortification / Supplements
    if (/vitamin|d3|b12|micronutrient|sun|mineral|calcium|zinc|fortifi|supplement/.test(text)) {
      return (
        <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shadow-2xs">
          <Sun className="w-5 h-5" />
        </div>
      );
    }

    // 7. Hydration / Water / Fluids
    if (/hydration|water|fluid|drink|cellular hydration/.test(text)) {
      return (
        <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20 shadow-2xs">
          <Droplets className="w-5 h-5" />
        </div>
      );
    }

    // 8. Restrictions / Uric Acid / Purine / Gout / Ban / Allergies
    if (/uric|purine|gout|ban|restrict|avoid|eliminat|allerg/.test(text)) {
      return (
        <div className="p-2 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20 shadow-2xs">
          <Ban className="w-5 h-5" />
        </div>
      );
    }

    // Default: Premium Sparkles
    return (
      <div className="p-2 rounded-xl bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20 shadow-2xs">
        <Sparkles className="w-5 h-5" />
      </div>
    );
  };
  const findLatestValidPlan = (allPlans) => {
    if (!allPlans || allPlans.length === 0) return null;


    const nonRejected = allPlans.filter((diet) => diet.status !== "rejected");
    nonRejected.sort(
      (a, b) => new Date(b.for_week_starting) - new Date(a.for_week_starting)
    );
    return nonRejected.length > 0 ? nonRejected[0] : null;
  };

  const fetchAndSetAllPlans = useCallback(async () => {
    try {
      const dietRes = await getDietByPatientId(id);

      const allDietsData = (dietRes.data.results || dietRes.data || []).sort(
        (a, b) => new Date(b.for_week_starting || b.created_at) - new Date(a.for_week_starting || a.created_at)
      );
      setAllDietPlans(allDietsData);

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Helper to compute start & end dates and duration for any plan
      const getPlanDateRange = (plan) => {
        const startStr = plan.for_week_starting || plan.created_at?.slice(0, 10);
        const startDate = new Date(startStr + "T00:00:00");
        const planDaysCount = plan.meals ? Object.keys(plan.meals).filter(k => k.toLowerCase().startsWith('day ')).length : 0;
        const durationDays = planDaysCount > 0 ? planDaysCount : 3;
        const endDate = new Date(startDate);
        endDate.setDate(startDate.getDate() + (durationDays - 1));
        endDate.setHours(23, 59, 59, 999);
        return { startDate, endDate, durationDays };
      };

      const candidatePlans = allDietsData.filter(
        (diet) => !diet.is_deleted && diet.status !== "rejected" && diet.status !== "failed"
      );

      // 1. Find approved plan that actively covers TODAY (startDate <= today <= endDate)
      let activePlanByDate = candidatePlans.find((plan) => {
        if (plan.status !== 'approved' && plan.status !== 'active') return false;
        const { startDate, endDate } = getPlanDateRange(plan);
        return today >= startDate && today <= endDate;
      });

      // 2. If no plan covers today, find closest approved plan with start date <= today (current/recent cycle)
      if (!activePlanByDate) {
        const currentOrPast = candidatePlans
          .filter((p) => p.status === 'approved' || p.status === 'active')
          .map((p) => ({ plan: p, ...getPlanDateRange(p) }))
          .filter((item) => item.startDate <= today)
          .sort((a, b) => b.startDate - a.startDate);

        if (currentOrPast.length > 0) {
          activePlanByDate = currentOrPast[0].plan;
        }
      }

      // 3. If all approved plans are future, pick nearest upcoming approved plan (starts soonest)
      if (!activePlanByDate) {
        const futurePlans = candidatePlans
          .filter((p) => p.status === 'approved' || p.status === 'active')
          .map((p) => ({ plan: p, ...getPlanDateRange(p) }))
          .filter((item) => item.startDate > today)
          .sort((a, b) => a.startDate - b.startDate);

        if (futurePlans.length > 0) {
          activePlanByDate = futurePlans[0].plan;
        }
      }

      // Fallback
      const latestPlanForDisplay = activePlanByDate || candidatePlans[0] || allDietsData[0] || null;

      // Filter for displayable plans in the dropdown with clear date ranges and accurate status tags
      const options = allDietsData.map((plan) => {
        const isArchived = plan.is_deleted || plan.status === 'archived' || plan.status === 'disabled';
        const { startDate, endDate, durationDays } = getPlanDateRange(plan);
        const isCurrentActive = latestPlanForDisplay && plan.id === latestPlanForDisplay.id;

        const dateRangeStr = `${startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;

        let statusTag = "Approved";
        if (isArchived) statusTag = "Disabled";
        else if (plan.status === 'pending' || plan.status === 'generating') statusTag = "Pending Review";
        else if (plan.status === 'rejected') statusTag = "Rejected";
        else if (plan.status === 'failed') statusTag = "Failed";
        else if (isCurrentActive && plan.status === 'approved') statusTag = "Current Active";
        else if (plan.status === 'approved' && startDate > today) statusTag = "Upcoming (Scheduled)";
        else if (plan.status === 'approved') statusTag = "Past Approved";
        else statusTag = plan.status ? plan.status.charAt(0).toUpperCase() + plan.status.slice(1) : "Unknown";

        const label = isCurrentActive
          ? `⭐ ${dateRangeStr} (${durationDays}-Day) · Current Active`
          : `${dateRangeStr} (${durationDays}-Day) · ${statusTag}`;

        return { id: plan.id, label, status: plan.status, is_deleted: isArchived, isCurrentActive };
      });
      setPlanOptions(options);
      return { latestPlan: latestPlanForDisplay, allDietsData };
    } catch (error) {
      console.error("Failed to fetch diet plans:", error);
      toast.error("Could not load diet plans.");
      return { latestPlan: null, allDietsData: [] };
    }
  }, [id]);
  const isCurrentPlanApproved = useMemo(() => {
    // We only display one diet plan at a time in the `diets` state array.
    // So, we can safely check the first (and only) item.
    if (diets && diets.length > 0) {
      return diets[0].status === 'approved';
    }
    return false; // Default to false if no diet is being displayed
  }, [diets]);

  const latestActiveDietPlan = useMemo(() => {
    return allDietPlans.find(
      (p) => !p.is_deleted && (p.status === "approved" || p.status === "active")
    );
  }, [allDietPlans]);


  useEffect(() => {
    let isMounted = true;

    const fetchPatientData = async () => {
      setIsLoading(true);
      setIsLoadingMeals(true);
      setIsLoadingAppointments(true);
      setIsLoadingWeightLogs(true);
      setIsLoadingReportsHistory(true);

      const today = new Date().toISOString().split("T")[0];

      // --- [ASYNC STREAMING] Launch secondary tab datasets concurrently without blocking initial page render ---
      getPatientMeals(id)
        .then((mealsRes) => {
          if (isMounted) {
            setMeals(mealsRes?.data?.results || (Array.isArray(mealsRes?.data) ? mealsRes.data : []));
          }
        })
        .catch((err) => console.warn("Failed to load meals:", err))
        .finally(() => {
          if (isMounted) setIsLoadingMeals(false);
        });

      getPatientWaterLogs(id)
        .then((waterRes) => {
          if (isMounted) {
            const list = Array.isArray(waterRes?.data?.results) ? waterRes.data.results : (Array.isArray(waterRes?.data) ? waterRes.data : []);
            setPatientWaterLogs(list);
          }
        })
        .catch((err) => console.warn("Failed to load water logs:", err));

      getPatientWeightLogs(id)
        .then((weightRes) => {
          if (isMounted) {
            const list = Array.isArray(weightRes?.data?.results) ? weightRes.data.results : (Array.isArray(weightRes?.data) ? weightRes.data : []);
            const sorted = [...list].sort((a, b) => new Date(b.date) - new Date(a.date));
            setPatientWeightLogs(sorted);
          }
        })
        .catch((err) => console.warn("Failed to load weight logs:", err))
        .finally(() => {
          if (isMounted) setIsLoadingWeightLogs(false);
        });

      getPatientAppointmentHistory(id)
        .then((apptsRes) => {
          if (isMounted) {
            const list = Array.isArray(apptsRes?.data) ? apptsRes.data : apptsRes?.data?.results || [];
            setPatientAppointments(list);
          }
        })
        .catch((err) => console.warn("Failed to load appointments:", err))
        .finally(() => {
          if (isMounted) setIsLoadingAppointments(false);
        });

      getAllLabReports(id)
        .then((allReportsHistoryRes) => {
          if (isMounted) {
            const allReports = (allReportsHistoryRes?.data?.results || (Array.isArray(allReportsHistoryRes?.data) ? allReportsHistoryRes.data : [])).sort(
              (a, b) => new Date(b.report_date) - new Date(a.report_date)
            );
            setAllLabReportsHistory(allReports);
          }
        })
        .catch((err) => console.warn("Failed to load lab reports history:", err))
        .finally(() => {
          if (isMounted) setIsLoadingReportsHistory(false);
        });

      // --- [FAST CORE DATA] Fetch only Profile, Diet Plans & Clinical Targets to render page INSTANTLY ---
      try {
        const [profileAndReportRes, plansResult, targetNutrientsRes] = await Promise.all([
          getPatientProfile(id).catch((err) => {
            if (err.response && err.response.status === 404) {
              return { data: { profile: null, latest_lab_report: null } };
            }
            throw err;
          }),
          fetchAndSetAllPlans().catch(() => ({ latestPlan: null, allDietsData: [] })),
          getTargetNutrients(id, today).catch(() => ({ data: null })),
        ]);

        if (!isMounted) return;

        const { profile: profData, latest_lab_report, diet_access } = profileAndReportRes.data || {};
        if (diet_access) {
          setDietAccess(diet_access);
        }

        if (profData) {
          setProfile(profData);
        } else {
          setProfile({ full_name: "New Patient (Profile Incomplete)" });
        }

        if (latest_lab_report) {
          setLabReports([latest_lab_report]);
          setSelectedReportId(latest_lab_report.id);
        } else {
          setLabReports([]);
        }

        setTargetNutrients(targetNutrientsRes?.data);

        const latestPlan = plansResult?.latestPlan;
        if (latestPlan) {
          setDiets([latestPlan]);
          setSelectedPlanId(latestPlan.id);
          const planDays = Object.keys(latestPlan.meals || {});
          if (planDays.length > 0) setActiveDayPerDiet({ [latestPlan.id]: planDays[0] });
        } else {
          setDiets([]);
          setSelectedPlanId(null);
        }
      } catch (err) {
        console.error("Critical error fetching patient details:", err);
        toast.error("Could not load critical patient data.");
        setProfile({ full_name: "Error Loading Patient" });
      } finally {
        if (isMounted) {
          setIsLoading(false); // Unblock screen immediately!
        }
      }
    };

    fetchPatientData();

    return () => {
      isMounted = false;
    };
  }, [id, fetchAndSetAllPlans]);

  useEffect(() => {
    const activeTabRef = tabRefs.current.find(
      (ref) => ref?.dataset.tabKey === activeTab
    );
    if (activeTabRef) {
      setUnderlineStyle({
        left: activeTabRef.offsetLeft,
        width: activeTabRef.offsetWidth,
      });
    }
  }, [activeTab]);

  const calculateAge = (dob) =>
    !dob
      ? "-"
      : Math.floor(
        (Date.now() - new Date(dob).getTime()) /
        (1000 * 60 * 60 * 24 * 365.25)
      );

  // --- [UPDATED & CORRECTED] The handleSave logic with explicit mapping ---
  const handleSave = async (dietId, day) => {
    setIsSaving(true);
    const dayChanges = editStates[dietId]?.[day];

    if (!dayChanges || Object.keys(dayChanges).length === 0) {
      toast.info("No changes to save.");
      setIsSaving(false);
      return;
    }

    const apiDayKey = day
      .replace(/_/g, " ")
      .replace(/\b\w/g, (l) => l.toUpperCase());

    const apiMealsForDay = {};

    // Iterate over the changed meals
    for (const rawMealKey in dayChanges) {
      const mealData = dayChanges[rawMealKey];

      // --- [THIS IS THE NEW MAPPING LOGIC] ---
      // 1. Normalize the key from our state (e.g., "Early Morning", "early-morning" all become "early morning")
      const normalizedKey = rawMealKey.replace(/-/g, " ").toLowerCase();

      // 2. Look up the correct API key from our mapping object.
      //    If a key is not found in the map, we'll use the original key as a safe fallback.
      const apiMealKey = MEAL_TYPE_API_MAPPING[normalizedKey] || rawMealKey;

      // For developers: log a warning if a meal type isn't in our map
      if (!MEAL_TYPE_API_MAPPING[normalizedKey]) {
        console.warn(`Meal type "${rawMealKey}" was not found in MEAL_TYPE_API_MAPPING. Using original key as fallback.`);
      }
      // --- [END OF NEW MAPPING LOGIC] ---

      // Construct the item object, as required by the API.
      if (mealData && mealData.food_name) {
        apiMealsForDay[apiMealKey] = { item: mealData.food_name };
      }
    }

    // The payload will now have the correctly mapped keys
    // e.g., { meals: { "Day 1": { "Early-Morning": { "item": "milk" } } } }
    const payload = { meals: { [apiDayKey]: apiMealsForDay } };

    try {
      const res = await editDiet(dietId, payload);
      toast.success("Changes saved!");

      const updatedFromRes = res?.data?.data || res?.data;
      if (updatedFromRes && updatedFromRes.id) {
        setDiets((prev) =>
          prev.map((d) => (d.id === dietId ? { ...d, ...updatedFromRes } : d))
        );
      }

      const { allDietsData } = await fetchAndSetAllPlans();
      if (allDietsData && Array.isArray(allDietsData)) {
        const updatedPlan = allDietsData.find((p) => p.id === dietId);
        if (updatedPlan) {
          setDiets([updatedPlan]);
        }
      }

      setEditingDay(null);
      setEditStates((prev) => {
        const newEditStates = { ...prev };
        if (newEditStates[dietId]) {
          delete newEditStates[dietId][day];
          if (Object.keys(newEditStates[dietId]).length === 0) {
            delete newEditStates[dietId];
          }
        }
        return newEditStates;
      });
    } catch (err) {
      console.error("Save failed:", err.response?.data || err.message);
      const errorMsg = err.response?.data?.error || err.response?.data?.detail || "Failed to save changes.";
      toast.error(errorMsg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditProfileClick = () => {
    // [UPDATED] Merge the current profile with the complete structure template.
    // This ensures all fields (even empty ones) are present for the edit form.
    setEditableProfile({
      ...PROFILE_STRUCTURE_TEMPLATE,
      ...profile,
    });
    setIsEditingProfile(true);
  };

  const handleCancelProfileEdit = () => {
    setIsEditingProfile(false);
    setEditableProfile(null);
  };

  const handleProfileInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setEditableProfile((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSaveProfile = async () => {
    setIsSavingProfile(true);
    try {
      const payload = { ...editableProfile };
      // Parse numbers if present and clean empty strings
      if (payload.weight_kg !== undefined && payload.weight_kg !== "" && payload.weight_kg !== null) {
        payload.weight_kg = parseFloat(payload.weight_kg);
      } else {
        payload.weight_kg = null;
      }
      if (payload.height_cm !== undefined && payload.height_cm !== "" && payload.height_cm !== null) {
        payload.height_cm = parseFloat(payload.height_cm);
      } else {
        payload.height_cm = null;
      }
      // Remove read-only fields
      delete payload.email;
      delete payload.full_name;
      delete payload.bmi;

      // Clean empty strings for optional date/string fields
      if (!payload.date_of_birth) payload.date_of_birth = null;

      const res = await updatePatientProfile(id, payload);

      // Use res.data directly, as it is the updated profile object.
      setProfile(res.data);

      setIsEditingProfile(false);
      setEditableProfile(null);
      toast.success("Profile updated successfully!");
    } catch (err) {
      console.error("Failed to update profile:", err);
      let errorMsg = "Failed to update profile.";
      const errorData = err.response?.data;
      if (typeof errorData === "string") {
        errorMsg = errorData;
      } else if (errorData?.detail) {
        errorMsg = errorData.detail;
      } else if (errorData?.errors) {
        const msgs = Object.entries(errorData.errors).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`);
        if (msgs.length > 0) errorMsg = msgs.join(" | ");
      } else if (typeof errorData === "object" && errorData !== null) {
        const msgs = Object.entries(errorData).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`);
        if (msgs.length > 0) errorMsg = msgs.join(" | ");
      }
      toast.error(errorMsg);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleOpenAddReportModal = () => {
    setNewReportDate(new Date().toISOString().split("T")[0]);
    setNewReportFile(null);
    setNewReportBiomarkers({});
    setIsAddReportModalOpen(true);
  };

  const handleCloseAddReportModal = () => {
    setIsAddReportModalOpen(false);
    setNewReportFile(null);
    setNewReportBiomarkers({});
  };

  const handleBiomarkerInputChange = (key, value) => {
    setNewReportBiomarkers((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleNewReportFileChange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(f.type)) {
      toast.error("Only PDF, JPG, PNG, and WebP files are allowed.");
      e.target.value = "";
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      toast.error("File size must be under 10MB.");
      e.target.value = "";
      return;
    }
    setNewReportFile(f);
  };

  const handleEditReportFileChange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(f.type)) {
      toast.error("Only PDF, JPG, PNG, and WebP files are allowed.");
      e.target.value = "";
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      toast.error("File size must be under 10MB.");
      e.target.value = "";
      return;
    }
    setEditReportFile(f);
  };

  const handleCreateLabReport = async (e) => {
    e.preventDefault();
    if (!newReportDate) {
      toast.error("Please select a valid report date.");
      return;
    }

    setIsSubmittingReport(true);
    try {
      const formData = new FormData();
      formData.append("report_date", newReportDate);
      if (newReportFile) {
        formData.append("report_file", newReportFile);
      }
      for (const [key, value] of Object.entries(newReportBiomarkers)) {
        if (value !== "" && value !== null && value !== undefined) {
          formData.append(key, value);
        }
      }

      const res = await createLabReport(id, formData);
      toast.success("Lab report created and uploaded successfully!");

      const allReportsRes = await getAllLabReports(id);
      const allReports = (Array.isArray(allReportsRes?.data) ? allReportsRes?.data : allReportsRes?.data?.results || []).sort(
        (a, b) => new Date(b.report_date) - new Date(a.report_date)
      );
      setAllLabReportsHistory(allReports);

      const createdId = res?.data?.id;
      const targetReport = (createdId && allReports.find((r) => r.id === createdId)) || allReports[0];
      if (targetReport) {
        setLabReports([targetReport]);
        setSelectedReportId(String(targetReport.id));
      }

      handleCloseAddReportModal();
    } catch (err) {
      console.error("Failed to add lab report:", err.response || err);
      const errorDetail = err.response?.data?.detail || err.response?.data?.error || (typeof err.response?.data === 'object' ? JSON.stringify(err.response?.data) : "Failed to add lab report.");
      toast.error(errorDetail);
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const handleEditReportClick = () => {
    if (labReports.length > 0) {
      setEditableReport(JSON.parse(JSON.stringify(labReports[0])));
      setEditReportFile(null);
      setIsEditingReport(true);
    }
  };

  const handleCancelReportEdit = () => {
    setIsEditingReport(false);
    setEditableReport(null);
    setEditReportFile(null);
  };

  const handleReportInputChange = (key, value) => {
    setEditableReport((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleSaveReport = async () => {
    if (!editableReport) return;
    setIsSavingReport(true);

    const originalReport = labReports[0] || {};
    const changesPayload = {};

    for (const key in editableReport) {
      if (
        Object.prototype.hasOwnProperty.call(editableReport, key) &&
        !['id', 'user', 'report_file'].includes(key)
      ) {
        if (editableReport[key] !== originalReport[key]) {
          changesPayload[key] = editableReport[key];
        }
      }
    }

    if (editableReport.report_date && editableReport.report_date !== originalReport.report_date) {
      changesPayload.report_date = editableReport.report_date;
    }

    if (Object.keys(changesPayload).length === 0 && !editReportFile) {
      toast.info("No changes were made.");
      setIsEditingReport(false);
      setEditableReport(null);
      setEditReportFile(null);
      setIsSavingReport(false);
      return;
    }

    try {
      const reportId = editableReport.id;
      const patientId = id;

      let payloadData = changesPayload;
      if (editReportFile) {
        const formData = new FormData();
        for (const [k, v] of Object.entries(changesPayload)) {
          if (v !== null && v !== undefined) {
            formData.append(k, v);
          }
        }
        formData.append("report_file", editReportFile);
        payloadData = formData;
      }

      await updateLabReport(patientId, reportId, payloadData);

      // Refresh the lab reports list after successful update
      const allReportsRes = await getAllLabReports(patientId);
      const allReports = (Array.isArray(allReportsRes?.data) ? allReportsRes?.data : allReportsRes?.data?.results || []).sort(
        (a, b) => new Date(b.report_date) - new Date(a.report_date)
      );
      setAllLabReportsHistory(allReports);

      const updatedReport = allReports.find((r) => r.id === reportId);
      if (updatedReport) {
        setLabReports([updatedReport]);
      }

      setIsEditingReport(false);
      setEditableReport(null);
      setEditReportFile(null);
      toast.success("Lab report updated successfully!");
    } catch (err) {
      console.error("Failed to update lab report:", err.response || err);
      const errorDetail = err.response?.data?.detail || err.response?.data?.error || (typeof err.response?.data === 'object' ? JSON.stringify(err.response?.data) : "Failed to update lab report.");
      toast.error(errorDetail);
    } finally {
      setIsSavingReport(false);
    }
  };

  const handleDeleteReport = async (reportId) => {
    if (!window.confirm("Are you sure you want to delete this lab report? This action cannot be undone.")) {
      return;
    }
    setIsSavingReport(true);
    try {
      await deleteLabReport(id, reportId);
      toast.success("Lab report deleted successfully.");

      const allReportsRes = await getAllLabReports(id);
      const allReports = (Array.isArray(allReportsRes?.data) ? allReportsRes?.data : allReportsRes?.data?.results || []).sort(
        (a, b) => new Date(b.report_date) - new Date(a.report_date)
      );
      setAllLabReportsHistory(allReports);

      if (allReports.length > 0) {
        setLabReports([allReports[0]]);
        setSelectedReportId(String(allReports[0].id));
      } else {
        setLabReports([]);
        setSelectedReportId("");
      }
      setIsEditingReport(false);
      setEditableReport(null);
      setEditReportFile(null);
    } catch (err) {
      console.error("Failed to delete lab report:", err.response || err);
      const errDetail = err.response?.data?.detail || err.response?.data?.error || "Failed to delete lab report.";
      toast.error(errDetail);
    } finally {
      setIsSavingReport(false);
    }
  };

  // --- All other handler functions remain unchanged ---
  const handleReportSelectionChange = (e) => {
    const newId = e.target.value;
    setSelectedReportId(newId);
    setLoadingReport(true);
    setTimeout(() => {
      // The logic to find a report by its ID is all we need now.
      const foundReport = allLabReportsHistory.find(
        (report) => String(report.id) === newId
      );
      setLabReports(foundReport ? [foundReport] : []);
      setLoadingReport(false);
    }, 300);
  };

  const handleNavigateToChat = () => {
    if (!id) {
      toast.error("Patient ID is missing, cannot open chat.");
      return;
    }
    navigate("/nutritionist/chat", {
      state: { openChatForUserId: id },
    });
  };

  const handlePlanChange = async (e) => {
    const newPlanId = e.target.value;
    setSelectedPlanId(newPlanId);
    const planToDisplay = allDietPlans.find(
      (p) => String(p.id) === String(newPlanId)
    );
    if (planToDisplay) {
      setDiets([planToDisplay]);
      const planDays = Object.keys(planToDisplay.meals || {}).filter(k =>
        k.toLowerCase().startsWith('day ')
      );
      if (planDays.length > 0) {
        setActiveDayPerDiet((prev) => ({ ...prev, [planToDisplay.id]: planDays[0] }));
      }
      const planSugs = planToDisplay.meals?.suggestions || planToDisplay.original_ai_plan?.suggestions;
      if (Array.isArray(planSugs) && planSugs.length > 0) {
        setAiSuggestions(planSugs);
        if (id) {
          localStorage.setItem(`trackintake_ai_suggestions_${id}`, JSON.stringify(planSugs));
        }
      } else if (profile && profile.full_name) {
        const fallback = getSmartFallbackSuggestions(profile, labReports?.[0]);
        setAiSuggestions(fallback);
      }
      setComment("");
      setEditingDay(null);
    }
  };

  const handleReview = async (dietId, action) => {
    if (action === "rejected" && !comment) {
      toast.warn("A comment is required to reject a plan.");
      return;
    }
    setIsReviewing(true);
    try {
      await reviewDietPlan(dietId, action, comment);
      toast.success(`Diet plan ${action} successfully.`);
      const { latestPlan } = await fetchAndSetAllPlans();
      setDiets(latestPlan ? [latestPlan] : []);
      setSelectedPlanId(latestPlan ? latestPlan.id : null);
      setComment("");
    } catch (err) {
      toast.error("Review submission failed.");
    } finally {
      setIsReviewing(false);
    }
  };

  const handleDisablePlan = async (dietId) => {
    if (window.confirm("Are you sure you want to disable this active diet plan?")) {
      setIsDisablingPlan(dietId);
      try {
        await archiveDietPlan(dietId);
        toast.success("Diet plan disabled successfully!");
        // Re-fetch all plans to update the UI
        const { latestPlan, allDietsData } = await fetchAndSetAllPlans();
        const updatedCurrentPlan = allDietsData?.find((p) => String(p.id) === String(dietId));
        if (updatedCurrentPlan) {
          setDiets([{ ...updatedCurrentPlan, is_deleted: true, status: 'disabled' }]);
          setSelectedPlanId(updatedCurrentPlan.id);
        } else if (latestPlan) {
          setDiets([latestPlan]);
          setSelectedPlanId(latestPlan.id);
        } else {
          setDiets([]);
          setSelectedPlanId(null);
        }
      } catch (err) {
        console.error("Failed to disable diet plan:", err);
        toast.error("Failed to disable plan.");
      } finally {
        setIsDisablingPlan(null);
      }
    }
  };

  const handleEnablePlan = async (dietId) => {
    if (window.confirm("Are you sure you want to enable and restore this diet plan as active?")) {
      setIsEnablingPlan(dietId);
      try {
        await restoreDietPlan(dietId);
        toast.success("Diet plan enabled and restored successfully!");
        // Re-fetch all plans to update the UI
        const { latestPlan, allDietsData } = await fetchAndSetAllPlans();
        const updatedCurrentPlan = allDietsData?.find((p) => String(p.id) === String(dietId));
        if (updatedCurrentPlan) {
          setDiets([{ ...updatedCurrentPlan, is_deleted: false, status: 'approved' }]);
          setSelectedPlanId(updatedCurrentPlan.id);
        } else if (latestPlan) {
          setDiets([latestPlan]);
          setSelectedPlanId(latestPlan.id);
        } else {
          setDiets([]);
          setSelectedPlanId(null);
        }
      } catch (err) {
        console.error("Failed to enable diet plan:", err);
        toast.error(err.response?.data?.error || "Failed to enable plan.");
      } finally {
        setIsEnablingPlan(null);
      }
    }
  };

  const handleMealSearchByDate = async (e) => {
    const input = e.target.value;
    setSelectedMealDate(input);
    if (!input) {
      setFilteredMeals([]);
      setFilteredWaterLogs([]);
      setActiveLogDate(null);
      return;
    }
    setIsSearchingMeals(true);
    try {
      const [mealsRes, waterRes] = await Promise.all([
        getPatientMealsByDate(id, input).catch(() => ({ data: { results: [] } })),
        getPatientWaterLogs(id, { date: input }).catch(() => ({ data: [] })),
      ]);
      setFilteredMeals(mealsRes.data?.results || mealsRes.data || []);
      const wList = Array.isArray(waterRes.data?.results)
        ? waterRes.data.results
        : (Array.isArray(waterRes.data) ? waterRes.data : []);
      setFilteredWaterLogs(wList);
    } catch (err) {
      toast.error("Failed to fetch logs.");
    } finally {
      setIsSearchingMeals(false);
    }
  };

  const handleClearMealDateFilter = () => {
    setSelectedMealDate("");
    setFilteredMeals([]);
    setFilteredWaterLogs([]);
    setActiveLogDate(null);
  };

  // Inside PatientDetailsPage.jsx

  const handleLogDateClick = async (date) => {
    const newActiveDate = activeLogDate === date ? null : date;
    setActiveLogDate(newActiveDate);

    if (newActiveDate) {
      // --- THE FIX IS HERE ---
      // 1. Create a Date object from the input string (e.g., "Thu Aug 03 2023").
      // This object correctly represents the local date.
      const localDate = new Date(date);

      // 2. Manually construct the YYYY-MM-DD string, avoiding timezone conversion methods.
      const year = localDate.getFullYear();
      // getMonth() is 0-indexed, so we add 1. Pad with '0' if it's a single digit.
      const month = String(localDate.getMonth() + 1).padStart(2, '0');
      // Pad with '0' if it's a single digit.
      const day = String(localDate.getDate()).padStart(2, '0');

      const formattedDateForApi = `${year}-${month}-${day}`;
      // --- END OF FIX ---

      if (
        !dailySummaries[formattedDateForApi] &&
        !loadingSummaries[formattedDateForApi]
      ) {
        setLoadingSummaries((prev) => ({
          ...prev,
          [formattedDateForApi]: true,
        }));
        try {
          // Now, this sends the correct date, e.g., "2023-08-03"
          const res = await getDailySummary(id, formattedDateForApi);
          setDailySummaries((prev) => ({
            ...prev,
            [formattedDateForApi]: res.data,
          }));
        } catch (err) {
          console.error(
            `Failed to fetch summary for ${formattedDateForApi}`,
            err
          );
        } finally {
          setLoadingSummaries((prev) => ({
            ...prev,
            [formattedDateForApi]: false,
          }));
        }
      }
    }
  };

  const handleFeedback = async (dietId, approved) => {
    setIsSubmittingFeedback(true);
    try {
      await submitFeedbackForML(dietId, feedback, approved);
      setFeedback("");
      toast.success("Feedback submitted!");
    } catch (err) {
      toast.error("Feedback submission failed.");
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  const handleOpenGenerateModal = () => {
    const todayStr = getLocalDateStr(0);
    if (!selectedStartDate || selectedStartDate < todayStr) {
      setSelectedStartDate(todayStr);
    }
    setIsGenerateModalOpen(true);
  };

  // --- [CORRECTED] handleGenerateDiet with start date selection and polling ---
  const handleGenerateDiet = async (startDateToUse) => {
    const targetDate = startDateToUse || selectedStartDate || getLocalDateStr(0);
    const todayStr = getLocalDateStr(0);

    if (targetDate < todayStr) {
      toast.error("Cannot generate diet plan for a past date. Please select today or a future date.");
      return;
    }

    setIsGenerateModalOpen(false);
    setIsGenerating(true);
    // Immediately clear suggestions for the generating session
    if (id) {
      localStorage.removeItem(`trackintake_ai_suggestions_${id}`);
    }
    setAiSuggestions([]);

    try {
      // 1️⃣ Backend returns placeholder plan immediately with start_date
      const res = await generateDietPlan(id, { start_date: targetDate });
      const placeholderPlan = res.data;

      const dateLabel = new Date(targetDate + "T00:00:00").toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
      toast.info(`AI generation started for start date: ${dateLabel}...`);

      // Show placeholder immediately
      setDiets([placeholderPlan]);
      setSelectedPlanId(placeholderPlan.id);

      const planId = placeholderPlan.id;

      const POLL_INTERVAL = 1500;   // 1.5 seconds for instant UI update
      const MAX_ATTEMPTS = 60;      // ~90 seconds max
      let attempts = 0;

      const poll = async () => {
        attempts++;

        try {
          const { allDietsData } = await fetchAndSetAllPlans();
          const updatedPlan = allDietsData.find(p => p.id === planId);

          if (!updatedPlan) {
            if (attempts < MAX_ATTEMPTS) {
              setTimeout(poll, POLL_INTERVAL);
            } else {
              toast.warn("Plan still processing. Please refresh later.");
              setIsGenerating(false);
            }
            return;
          }

          // ✅ SUCCESS
          if (updatedPlan.status === "pending" || updatedPlan.status === "approved") {
            toast.success("Diet plan generated successfully!");
            setDiets([updatedPlan]);
            const planDays = Object.keys(updatedPlan.meals || {}).filter(k => k.toLowerCase().startsWith('day '));
            if (planDays.length > 0) {
              setActiveDayPerDiet(prev => ({ ...prev, [updatedPlan.id]: planDays[0] }));
            }
            const newSugs = updatedPlan.meals?.suggestions || updatedPlan.original_ai_plan?.suggestions;
            if (Array.isArray(newSugs) && newSugs.length > 0) {
              setAiSuggestions(newSugs);
              if (id) {
                localStorage.setItem(`trackintake_ai_suggestions_${id}`, JSON.stringify(newSugs));
              }
            } else if (profile && profile.full_name) {
              const fallback = getSmartFallbackSuggestions(profile, labReports?.[0]);
              setAiSuggestions(fallback);
            }
            setIsGenerating(false);
            return;
          }

          // ❌ FAILED
          if (updatedPlan.status === "failed") {
            toast.error("AI failed to generate the plan.");
            setDiets([updatedPlan]);
            setIsGenerating(false);
            return;
          }

          // 🔄 STILL GENERATING
          if (updatedPlan.status === "generating") {
            if (attempts < MAX_ATTEMPTS) {
              setTimeout(poll, POLL_INTERVAL);
            } else {
              toast.warn("Still generating. Please check later.");
              setIsGenerating(false);
            }
          }

        } catch (err) {
          console.error("Polling error:", err);
          toast.error("Error checking plan status.");
          setIsGenerating(false);
        }
      };

      setTimeout(poll, 1200);

    } catch (err) {
      const msg =
        err.response?.data?.detail ||
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Failed to start generation.";
      if (err.response?.status === 403) {
        setDietAccess({ allowed: false, reason: msg });
      }
      toast.error(msg);
      setIsGenerating(false);
    }
  };



  const handleInputChange = (dietId, day, mealType, field, value) => {
    setEditStates((prev) => {
      // Get previous changes for the specific day, or start with a new empty object.
      const dayChanges = prev[dietId]?.[day] || {};

      // Get previous changes for the specific meal, or start with a new empty object.
      const mealChanges = dayChanges[mealType] || {};

      return {
        ...prev, // Keep state for other diet plans
        [dietId]: {
          ...(prev[dietId] || {}), // Keep state for other days in this diet plan
          [day]: {
            ...dayChanges, // Keep other meal changes for this day
            [mealType]: {
              ...mealChanges, // Keep other field changes for this meal (for future-proofing)
              [field]: value, // Apply the specific change
            },
          },
        },
      };
    });
  };

  const handleCancelEdit = (dietId, day) => {
    setEditingDay(null);
    setEditStates((prev) => {
      const newEditStates = { ...prev };
      if (newEditStates[dietId]) {
        const newDietDayStates = { ...newEditStates[dietId] };
        delete newDietDayStates[day];
        if (Object.keys(newDietDayStates).length === 0) {
          delete newEditStates[dietId];
        } else {
          newEditStates[dietId] = newDietDayStates;
        }
      }
      return newEditStates;
    });
  };

  // --- Calculate daily totals for a diet plan day (including active edits) ---
  const getDailyTotals = useCallback((diet, day) => {
    if (!diet || !diet.meals) return null;
    const planDays = Object.keys(diet.meals || {}).filter(k => k.toLowerCase().startsWith('day '));
    const targetDay = day || activeDayPerDiet[diet.id] || (planDays.length > 0 ? planDays[0] : null);
    if (!targetDay || !diet.meals[targetDay]) return null;

    const totals = {
      Calories: 0,
      Protein: 0,
      Carbs: 0,
      Fats: 0,
      Fiber: 0,
      Sugar: 0,
    };
    const mealsForDay = diet.meals[targetDay];
    for (const mealKey in mealsForDay) {
      const defaultMeal = mealsForDay[mealKey] || {};
      const editedMeal = editStates[diet.id]?.[targetDay]?.[mealKey] || {};
      for (const nutrient in totals) {
        const val = editedMeal[nutrient] !== undefined ? editedMeal[nutrient] : defaultMeal[nutrient];
        totals[nutrient] += parseFloat(val || 0);
      }
    }
    return totals;
  }, [activeDayPerDiet, editStates]);

  const dailyTotals = useMemo(() => {
    const activeDietPlan = diets[0];
    if (!activeDietPlan || !activeDietPlan.meals) return null;
    const planDays = Object.keys(activeDietPlan.meals || {}).filter(k => k.toLowerCase().startsWith('day '));
    const activeDay = activeDayPerDiet[activeDietPlan.id] || (planDays.length > 0 ? planDays[0] : null);
    return getDailyTotals(activeDietPlan, activeDay);
  }, [diets, activeDayPerDiet, getDailyTotals]);

  // --- Calculate daily targets for a specific date based on diet plans & clinical targets ---
  const getTargetForDate = useCallback((dateInput) => {
    if (!dateInput) return null;
    const targetDateObj = new Date(dateInput);
    if (isNaN(targetDateObj.getTime())) return null;

    const tYear = targetDateObj.getFullYear();
    const tMonth = String(targetDateObj.getMonth() + 1).padStart(2, '0');
    const tDay = String(targetDateObj.getDate()).padStart(2, '0');

    const candidatePlans = [...(allDietPlans || []), ...(diets || [])].filter(
      (p, idx, self) =>
        p &&
        !p.is_deleted &&
        p.status !== "rejected" &&
        p.status !== "failed" &&
        self.findIndex((s) => s.id === p.id) === idx
    );

    let matchedPlan = null;
    let matchedDayKey = null;
    let matchType = "";

    // 1. Direct calendar match with plan start date
    for (const plan of candidatePlans) {
      if (!plan?.meals) continue;
      const planDays = Object.keys(plan.meals)
        .filter((k) => k.toLowerCase().startsWith("day "))
        .sort((a, b) => {
          const numA = parseInt(a.replace(/[^0-9]/g, ""), 10) || 0;
          const numB = parseInt(b.replace(/[^0-9]/g, ""), 10) || 0;
          return numA - numB;
        });
      if (planDays.length === 0) continue;

      const startRaw = plan.for_week_starting || plan.created_at?.slice(0, 10);
      if (!startRaw) continue;

      const [pY, pM, pD] = startRaw.split("-").map(Number);
      if (!pY || !pM || !pD) continue;
      const planStartUTC = Date.UTC(pY, pM - 1, pD);
      const targetUTC = Date.UTC(tYear, parseInt(tMonth, 10) - 1, parseInt(tDay, 10));
      const diffDays = Math.round((targetUTC - planStartUTC) / (1000 * 60 * 60 * 24));

      if (diffDays >= 0 && diffDays < planDays.length) {
        const candidateKey = planDays[diffDays];
        if (candidateKey && plan.meals[candidateKey]) {
          matchedPlan = plan;
          matchedDayKey = candidateKey;
          matchType = "exact";
          break;
        }
      }
    }

    // 2. Cycle match on approved or active plan if outside exact duration
    if (!matchedPlan && candidatePlans.length > 0) {
      const activePlan = candidatePlans.find((p) => p.status === "approved") || candidatePlans[0];
      if (activePlan?.meals) {
        const planDays = Object.keys(activePlan.meals)
          .filter((k) => k.toLowerCase().startsWith("day "))
          .sort((a, b) => {
            const numA = parseInt(a.replace(/[^0-9]/g, ""), 10) || 0;
            const numB = parseInt(b.replace(/[^0-9]/g, ""), 10) || 0;
            return numA - numB;
          });
        if (planDays.length > 0) {
          const startRaw = activePlan.for_week_starting || activePlan.created_at?.slice(0, 10);
          if (startRaw) {
            const [pY, pM, pD] = startRaw.split("-").map(Number);
            if (pY && pM && pD) {
              const planStartUTC = Date.UTC(pY, pM - 1, pD);
              const targetUTC = Date.UTC(tYear, parseInt(tMonth, 10) - 1, parseInt(tDay, 10));
              const diffDays = Math.round((targetUTC - planStartUTC) / (1000 * 60 * 60 * 24));
              if (diffDays >= 0) {
                const cyclicIndex = diffDays % planDays.length;
                matchedPlan = activePlan;
                matchedDayKey = planDays[cyclicIndex];
                matchType = "cycle";
              }
            }
          }
          if (!matchedPlan) {
            matchedPlan = activePlan;
            matchedDayKey = planDays[0];
            matchType = "plan_default";
          }
        }
      }
    }

    let totals = null;
    if (matchedPlan && matchedDayKey) {
      totals = getDailyTotals(matchedPlan, matchedDayKey);
    }

    const fallbackCals = targetNutrients?.recommended_calories || 0;
    const fallbackProtein = targetNutrients?.macronutrients?.protein_g ?? targetNutrients?.protein_g ?? 0;
    const fallbackCarbs = targetNutrients?.macronutrients?.carbs_g ?? targetNutrients?.carbs_g ?? 0;
    const fallbackFats = targetNutrients?.macronutrients?.fats_g ?? targetNutrients?.fats_g ?? 0;
    const fallbackSugar = targetNutrients?.macronutrients?.sugar_g ?? targetNutrients?.sugar_g ?? 0;
    const fallbackFiber = targetNutrients?.macronutrients?.fiber_g ?? targetNutrients?.fiber_g ?? 0;
    const fallbackWater = targetNutrients?.water?.recommended_ml || 2500;

    const calories = totals?.Calories || fallbackCals;
    const protein = totals?.Protein || fallbackProtein;
    const carbs = totals?.Carbs || fallbackCarbs;
    const fats = totals?.Fats || fallbackFats;
    const fiber = totals?.Fiber || fallbackFiber;
    const sugar = totals?.Sugar || fallbackSugar;
    const water_ml = fallbackWater;

    let planLabel = "";
    if (matchedPlan && matchedDayKey) {
      if (matchType === "exact") {
        planLabel = `${matchedPlan.status === "approved" ? "Plan" : "Diet"}: ${matchedDayKey}`;
      } else if (matchType === "cycle") {
        planLabel = `Cycle: ${matchedDayKey}`;
      } else {
        planLabel = `${matchedDayKey} Target`;
      }
    } else {
      planLabel = "Target Goal";
    }

    const plannedMeals = [];
    if (matchedPlan?.meals && matchedDayKey && matchedPlan.meals[matchedDayKey]) {
      const dayMealsObj = matchedPlan.meals[matchedDayKey];
      for (const mealKey of Object.keys(dayMealsObj)) {
        if (mealKey.toLowerCase().includes("flag") || mealKey.toLowerCase().includes("suggestion")) continue;
        const m = dayMealsObj[mealKey];
        if (m && typeof m === "object") {
          plannedMeals.push({
            slot: mealKey.replace(/-/g, " "),
            food_name: m.food_name || m.item || m.title || "Planned Meal Item",
            quantity: m.quantity || m.portion || (m.Gram_Equivalent ? `${m.Gram_Equivalent}g` : ""),
            calories: Math.round(m.Calories || m.calories || 0),
            protein: Math.round(m.Protein || m.protein || 0),
            carbs: Math.round(m.Carbs || m.carbs || 0),
            fats: Math.round(m.Fats || m.fats || m.fat || 0),
          });
        }
      }

      // Order planned meals strictly chronologically: Early Morning -> Breakfast -> Mid-Morning -> Lunch -> Evening Snack -> Dinner -> Bedtime
      plannedMeals.sort((a, b) => {
        const rankA = getMealSlotRank(a.slot);
        const rankB = getMealSlotRank(b.slot);
        if (rankA !== rankB) return rankA - rankB;
        return a.slot.localeCompare(b.slot);
      });
    }

    return {
      calories: Math.round(calories),
      protein: Math.round(protein),
      carbs: Math.round(carbs),
      fats: Math.round(fats),
      fiber: Math.round(fiber),
      sugar: Math.round(sugar),
      water_ml: Math.round(water_ml),
      planLabel,
      matchedPlan,
      matchedDayKey,
      plannedMeals,
    };
  }, [allDietPlans, diets, getDailyTotals, targetNutrients]);

  const TABS = [
    { key: "profile", label: "Profile", icon: <FaUser /> },
    { key: "reports", label: "Lab Reports", icon: <FaFileMedicalAlt /> },
    { key: "meals", label: "Meal Log", icon: <Utensils /> },
    { key: "water", label: "Water Intake", icon: <Droplets size={16} /> },
    { key: "weight", label: "Weight Logs", icon: <Scale size={16} /> },
    { key: "diet", label: "Diet Plans", icon: <CalendarCheck /> },
    { key: "appointments", label: "Appointments & History", icon: <Clock size={16} /> },
  ];
  const mealTypeStyles = {
    "early-morning":
      "bg-[var(--color-accent-1-bg-subtle)] text-[var(--color-accent-1-text)]",
    breakfast:
      "bg-[var(--color-success-bg-subtle)] text-[var(--color-success-text)]",
    "mid-morning-snack":
      "bg-[var(--color-accent-2-bg-subtle)] text-[var(--color-accent-2-text)]",
    lunch:
      "bg-[var(--color-warning-bg-subtle)] text-[var(--color-warning-text)]",
    "afternoon-snack":
      "bg-[var(--color-accent-3-bg-subtle)] text-[var(--color-accent-3-text)]",
    dinner:
      "bg-[var(--color-danger-bg-subtle)] text-[var(--color-danger-text)]",
    bedtime: "bg-[var(--color-info-bg-subtle)] text-[var(--color-info-text)]",
    uncategorized:
      "bg-[var(--color-bg-interactive-subtle)] text-[var(--color-text-muted)]",
  };
  const mealTypeIcons = {
    "early-morning": <Soup size={18} />,
    breakfast: <Apple size={18} />,
    "mid-morning-snack": <Sandwich size={18} />,
    lunch: <Salad size={18} />,
    "afternoon-snack": <Sandwich size={18} />,
    dinner: <Drumstick size={18} />,
    bedtime: <Soup size={18} />,
    uncategorized: <Utensils size={18} />,
  };
  const hasPendingPlan = allDietPlans.some(
    (diet) =>
      !diet.is_deleted &&
      (diet.status === "pending" || diet.status === "generating")
  );

  const currentPlan = diets[0];

  const isPlanRenderable =
    currentPlan &&
    currentPlan.status !== "generating" &&
    currentPlan.meals &&
    Object.keys(currentPlan.meals).length > 0;


  const mealsToDisplay = selectedMealDate ? filteredMeals : meals;
  const mealGroups = useMemo(() => {
    return mealsToDisplay.reduce((acc, meal) => {
      const date = new Date(meal.date).toDateString();
      if (!acc[date]) acc[date] = [];
      acc[date].push(meal);
      return acc;
    }, {});
  }, [mealsToDisplay]);

  const waterToDisplay = selectedMealDate ? filteredWaterLogs : patientWaterLogs;
  const waterGroups = useMemo(() => {
    return waterToDisplay.reduce((acc, log) => {
      const date = new Date(log.date).toDateString();
      if (!acc[date]) acc[date] = [];
      acc[date].push(log);
      return acc;
    }, {});
  }, [waterToDisplay]);

  // Combine dates that have either meals or water logs
  const sortedMealDates = useMemo(() => {
    const dateSet = new Set([...Object.keys(mealGroups), ...Object.keys(waterGroups)]);
    return Array.from(dateSet).sort((a, b) => new Date(b) - new Date(a));
  }, [mealGroups, waterGroups]);

  const indexOfLastMealDay = mealCurrentPage * mealsPerPage;
  const indexOfFirstMealDay = indexOfLastMealDay - mealsPerPage;
  const currentMealDays = sortedMealDates.slice(
    indexOfFirstMealDay,
    indexOfLastMealDay
  );
  const maxMealPage = Math.ceil(sortedMealDates.length / mealsPerPage);

  if (isLoading)
    return (
      <div className="flex justify-center items-center h-screen bg-[var(--color-bg-app)]">
        <PulsingDotsLoader />
      </div>
    );
  if (!profile)
    return (
      <div className="flex justify-center items-center h-screen bg-[var(--color-bg-app)]">
        <p className="text-xl text-[var(--color-danger-text)]">
          Could not load patient profile.
        </p>
      </div>
    );

  return (
    <div className="bg-[var(--color-bg-app)] font-[var(--font-primary)]">
      <ToastContainer position="top-right" autoClose={4000} theme="light" />
      <main className="text-[var(--color-text-default)] p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
        <motion.header
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 p-4 sm:p-6 bg-[var(--color-bg-surface)] rounded-2xl shadow-xl border-2 border-[var(--color-border-default)]"
        >
          <div className="mb-4">
            <BackButton label="Back to Patient List" to="/nutritionist" />
          </div>
          <div className="flex flex-col lg:flex-row items-start justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6 flex-grow w-full lg:w-auto">
              <div className="p-3 sm:p-4 bg-[var(--color-primary-bg-subtle)] text-[var(--color-primary)] rounded-full text-3xl sm:text-5xl ring-4 ring-[var(--color-primary)]/20 shrink-0">
                <FaUser />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                  <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[var(--color-text-strong)] font-[var(--font-primary)] tracking-tight break-words">
                    {profile.full_name}
                  </h1>
                  <motion.div
                    initial="hidden"
                    whileHover="visible"
                    className="relative shrink-0"
                  >
                    <motion.button
                      onClick={handleNavigateToChat}
                      whileHover={{ scale: 1.1, rotate: 5 }}
                      whileTap={{ scale: 0.9 }}
                      className="p-2.5 sm:p-3 text-[var(--color-text-muted)] bg-[var(--color-bg-app)] rounded-full shadow-md border-2 border-[var(--color-border-default)] transition-colors duration-300 hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-bg-subtle)] hover:border-[var(--color-primary)]/50"
                      aria-label={`Chat with ${profile.full_name}`}
                    >
                      <MessageSquare size={18} className="sm:w-5 sm:h-5" />
                    </motion.button>
                    <motion.div
                      variants={{
                        hidden: { opacity: 0, y: 5, scale: 0.95 },
                        visible: { opacity: 1, y: 0, scale: 1 },
                      }}
                      transition={{ duration: 0.2, ease: "easeOut" }}
                      className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-1.5 text-xs font-semibold text-white bg-[var(--color-text-strong)] rounded-md shadow-lg pointer-events-none"
                    >
                      Chat with {profile.full_name.split(" ")[0]}
                      <div className="absolute left-1/2 -translate-x-1/2 top-full w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-[var(--color-text-strong)]"></div>
                    </motion.div>
                  </motion.div>
                </div>
                <p className="text-sm sm:text-lg text-[var(--color-text-default)] font-[var(--font-secondary)] mt-1">
                  Patient ID: {id}
                </p>
              </div>
            </div>
            {targetNutrients && (
              <div className="w-full lg:w-auto mt-2 lg:mt-0 p-3.5 sm:p-4 bg-[var(--color-bg-surface-alt)] border-2 border-[var(--color-border-default)] rounded-2xl shadow-sm">
                {/* Header */}
                <div className="flex items-center gap-3 sm:gap-4 mb-3 sm:mb-4 border-b border-dashed border-[var(--color-border-default)] pb-2.5 sm:pb-3">
                  <Flame className="text-[var(--color-primary)] w-6 h-6 sm:w-8 sm:h-8 transition-transform duration-300 hover:scale-110 shrink-0" />
                  <div>
                    <h3 className="text-[11px] sm:text-xs font-semibold uppercase text-[var(--color-text-muted)] tracking-wider font-[var(--font-secondary)]">
                      Target Calories
                    </h3>
                    <p className="text-xl sm:text-2xl font-bold text-[var(--color-text-strong)] leading-tight font-[var(--font-primary)]">
                      {Math.round(targetNutrients.recommended_calories)}{" "}
                      <span className="text-sm sm:text-base font-semibold text-[var(--color-primary)] ml-1">kcal</span>
                    </p>
                  </div>
                </div>

                {/* Nutrients */}
                <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-5 gap-2.5 sm:gap-4 justify-items-center text-center font-[var(--font-secondary)]">
                  {[
                    { label: "Protein", value: targetNutrients.macronutrients?.protein_g, icon: <Drumstick size={18} /> },
                    { label: "Carbs", value: targetNutrients.macronutrients?.carbs_g, icon: <Wheat size={18} /> },
                    { label: "Fats", value: targetNutrients.macronutrients?.fats_g, icon: <Droplets size={18} /> },
                    { label: "Sugar", value: targetNutrients.macronutrients?.sugar_g, icon: <Apple size={18} /> },
                    { label: "Fiber", value: targetNutrients.macronutrients?.fiber_g, icon: <Leaf size={18} /> },
                  ].map((n) => (
                    <div key={n.label} className="flex flex-col items-center w-full max-w-[5rem] group transition-all duration-200">
                      <div className="flex items-center gap-1 text-[var(--color-text-strong)]">
                        <span className="text-[var(--color-primary)] group-hover:scale-110 transition-transform duration-200">
                          {n.icon}
                        </span>
                        <p className="font-bold text-base sm:text-lg">
                          {Math.round(n.value)}
                          <span className="text-[12px] sm:text-[13px] font-semibold text-[var(--color-primary)] ml-0.5">g</span>
                        </p>
                      </div>
                      <p className="text-[11px] sm:text-[13px] font-semibold text-[var(--color-text-muted)] uppercase mt-1 tracking-wide">
                        {n.label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="mt-6 pt-6 border-t-2 border-dashed border-[var(--color-border-default)] flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-[var(--font-secondary)]">
            <div className="flex items-center gap-2 font-semibold">
              <FaEnvelope className="text-[var(--color-primary)]" />
              {profile.email}
            </div>
            <div className="flex items-center gap-2 capitalize font-semibold">
              <FaVenusMars className="text-[var(--color-primary)]" />
              {profile.gender}
            </div>
            <div className="flex items-center gap-2 font-semibold">
              <FaBirthdayCake className="text-[var(--color-primary)]" />
              {calculateAge(profile.date_of_birth)} years old
            </div>
          </div>
        </motion.header>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0, transition: { delay: 0.1 } }}
          className="bg-[var(--color-bg-surface)] rounded-3xl border-2 border-[var(--color-border-default)] shadow-xl p-3 sm:p-6"
        >
          <nav className="relative mb-6">
            <div className="flex justify-start border-b-2 border-[var(--color-border-default)] overflow-x-auto no-scrollbar gap-1 sm:gap-2">
              {TABS.map((tab, index) => (
                <button
                  key={tab.key}
                  ref={(el) => (tabRefs.current[index] = el)}
                  data-tab-key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`relative flex-shrink-0 flex items-center gap-2.5 px-4 sm:px-6 py-3 text-sm sm:text-base font-semibold transition-colors duration-300 outline-none ${activeTab === tab.key
                      ? "text-[var(--color-primary)]"
                      : "text-[var(--color-text-default)] hover:text-[var(--color-text-strong)]"
                    }`}
                >
                  {tab.icon} <span>{tab.label}</span>
                </button>
              ))}
            </div>
            <motion.div
              className="absolute bottom-0 h-1 bg-[var(--color-primary)] rounded-full"
              animate={underlineStyle}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
            />
          </nav>

          <div className="p-2 sm:p-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >

                {activeTab === "profile" && (
                  <div>
                    {/* --- [NEW] Edit/Save/Cancel controls for Profile --- */}
                    <div className="flex justify-end items-center mb-4 gap-3">
                      {isEditingProfile ? (
                        <>
                          <button
                            onClick={handleCancelProfileEdit}
                            className="flex items-center gap-2 px-4 py-2 rounded-lg font-semibold text-sm bg-[var(--color-bg-interactive-subtle)] text-[var(--color-text-default)] hover:bg-opacity-80"
                          >
                            <FaTimes /> Cancel
                          </button>
                          <button
                            onClick={handleSaveProfile}
                            disabled={isSavingProfile}
                            className="flex items-center justify-center gap-2 px-4 py-2 w-28 rounded-lg font-semibold text-sm bg-[var(--color-success-bg)] text-[var(--color-success-text)] hover:bg-[var(--color-success-bg-hover)] disabled:opacity-50"
                          >
                            {isSavingProfile ? <FaSpinner className="animate-spin" /> : <FaSave />} Save
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={handleEditProfileClick}
                          className="flex items-center gap-2 px-4 py-2 rounded-lg font-semibold text-sm bg-[var(--color-primary-bg-subtle)] text-[var(--color-primary)] hover:bg-[var(--color-primary-bg)] hover:text-[var(--color-text-on-primary)] transition-all duration-200"
                        >
                          <FaPencilAlt /> Edit Profile
                        </button>
                      )}
                    </div>

                    {/* --- [UPDATED] The rest of the profile section --- */}
                    {/* --- [FULLY UPDATED] Profile content section --- */}
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                      {/* Left Column: Stats & Preferences */}
                      <div className="space-y-6">
                        <h3 className="text-xl font-[var(--font-secondary)] font-semibold text-[var(--color-text-strong)]">
                          Core Statistics
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <ContentCard className="text-center">
                            <p className="text-sm text-[var(--color-text-muted)] font-semibold">Height</p>
                            {isEditingProfile ? (
                              <input type="number" name="height_cm" value={editableProfile.height_cm || ""} onChange={handleProfileInputChange} className="mt-1 text-3xl font-bold w-full text-center bg-transparent focus:outline-none" />
                            ) : (
                              <p className="mt-1 text-3xl font-bold text-[var(--color-text-strong)]">
                                {profile.height_cm ? `${profile.height_cm} cm` : "Not Set"}
                              </p>
                            )}
                          </ContentCard>
                          <ContentCard className="text-center">
                            <p className="text-sm text-[var(--color-text-muted)] font-semibold">Weight</p>
                            {isEditingProfile ? (
                              <input type="number" name="weight_kg" value={editableProfile.weight_kg || ""} onChange={handleProfileInputChange} className="mt-1 text-3xl font-bold w-full text-center bg-transparent focus:outline-none" />
                            ) : (
                              <p className="mt-1 text-3xl font-bold text-[var(--color-text-strong)]">
                                {profile.weight_kg ? `${profile.weight_kg} kg` : "Not Set"}
                              </p>
                            )}
                          </ContentCard>
                          <ContentCard className="text-center">
                            <p className="text-sm text-[var(--color-text-muted)] font-semibold">BMI</p>
                            <p className="mt-1 text-3xl font-bold text-[var(--color-text-strong)]">{profile.bmi?.toFixed(1) || "Not Set"}</p>
                          </ContentCard>
                        </div>

                        <h3 className="text-xl font-[var(--font-secondary)] font-semibold text-[var(--color-text-strong)] pt-4 border-t-2 border-dashed border-[var(--color-border-default)]">
                          Goals & Preferences
                        </h3>
                        <div className="space-y-4">
                          {/* Dynamic Fields */}
                          {[
                            { icon: FaBullseye, label: "Primary Goal", key: "goal", options: goals },
                            { icon: Zap, label: "Activity Level", key: "activity_level", options: activityLevels },
                            { icon: Utensils, label: "Dietary Preference", key: "diet_type", options: dietTypeOptions },
                            { icon: FaAllergies, label: "Allergies", key: "allergies", options: allergyOptions },
                          ].map(({ icon: Icon, label, key, options }) => (
                            <ContentCard key={key} className="flex items-center gap-4">
                              <span className="text-2xl text-[var(--color-primary)] p-2 bg-[var(--color-primary-bg-subtle)] rounded-lg"><Icon /></span>
                              <div className="w-full">
                                <p className="text-sm text-[var(--color-text-default)]">{label}</p>
                                {isEditingProfile ? (


                                  <Select
                                    styles={themedSelectStyles}
                                    options={options}
                                    value={options.find(opt => opt.value === (editableProfile?.[key] || ''))}
                                    onChange={(selected) => handleProfileInputChange({ target: { name: key, value: selected.value } })}

                                    // [ADD THESE TWO PROPS TO FIX OVERLAPPING]
                                    menuPosition="fixed"
                                    menuPortalTarget={document.body}
                                  />
                                ) : (
                                  <p className="capitalize font-semibold text-[var(--color-text-strong)]">{profile[key]?.replace(/_/g, " ") || 'Not Set'}</p>
                                )}
                              </div>
                            </ContentCard>
                          ))}
                        </div>
                      </div>

                      {/* Right Column: Medical Summary */}
                      <div className="space-y-6">
                        <h3 className="text-xl font-[var(--font-secondary)] font-semibold text-[var(--color-text-strong)]">
                          Medical Summary
                        </h3>
                        <ContentCard>
                          <p className="text-sm text-[var(--color-text-default)] font-semibold mb-3">Reported Chronic Conditions</p>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                            {isEditingProfile ? (
                              medicalConditions.map(({ field, label }) => (
                                <label key={field} className="flex items-center gap-3 font-semibold cursor-pointer">
                                  <input type="checkbox" name={field} checked={!!editableProfile?.[field]} onChange={handleProfileInputChange} className="h-4 w-4 rounded border-gray-300 text-[var(--color-primary)] focus:ring-[var(--color-primary)]" />
                                  {label}
                                </label>
                              ))
                            ) : (
                              medicalConditions.some(c => profile[c.field]) ? (
                                medicalConditions.map(({ field, label }) =>
                                  profile[field] && (
                                    <div key={field} className="flex items-center gap-1.5 px-2 py-1 rounded bg-[var(--color-warning-bg-subtle)] text-[var(--color-warning-text)] font-semibold"><FaCheck />{label}</div>
                                  )
                                )
                              ) : (
                                <p className="text-sm text-gray-500 col-span-2">None Reported</p>
                              )
                            )}
                          </div>
                        </ContentCard>
                        <ContentCard>
                          <p className="text-sm text-[var(--color-text-default)] font-semibold mb-2">Family Medical History</p>
                          {isEditingProfile ? (
                            <textarea name="family_history" value={editableProfile.family_history || ""} onChange={handleProfileInputChange} rows="4" className="w-full text-sm bg-[var(--color-bg-app)] focus:outline-none border-2 border-[var(--color-border-default)] focus:border-[var(--color-primary)] rounded-md p-2" />
                          ) : (
                            <p className="text-sm text-[var(--color-text-strong)] whitespace-pre-wrap">{profile.family_history || "None Reported"}</p>
                          )
                          }
                        </ContentCard>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "reports" && (
                  <div>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                      <div className="flex items-center gap-3">
                        <h2 className="text-2xl font-[var(--font-secondary)] font-bold text-[var(--color-text-strong)]">
                          Lab Reports
                        </h2>
                        {allLabReportsHistory.length > 0 && (
                          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[var(--color-primary-bg-subtle)] text-[var(--color-primary)] border border-[var(--color-primary)]/20">
                            {allLabReportsHistory.length} {allLabReportsHistory.length === 1 ? "Report" : "Reports"}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 flex-wrap w-full sm:w-auto">
                        {allLabReportsHistory.length > 0 && (
                          <div className="relative group w-full sm:w-auto">
                            <select
                              id="report-selector"
                              value={selectedReportId}
                              onChange={handleReportSelectionChange}
                              disabled={isEditingReport}
                              className="appearance-none w-full sm:w-56 cursor-pointer bg-[var(--color-bg-surface)] border-2 border-[var(--color-border-default)] text-sm text-[var(--color-text-strong)] font-semibold py-2.5 pl-4 pr-10 rounded-lg shadow-sm transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[var(--color-bg-surface)] focus:ring-[var(--color-primary)] hover:border-[var(--color-primary)] hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {allLabReportsHistory.map((report) => (
                                <option key={report.id} value={report.id}>
                                  Report: {new Date(report.report_date + 'T00:00:00').toLocaleDateString()}
                                </option>
                              ))}
                            </select>
                            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-[var(--color-text-muted)] transition-colors duration-300 group-hover:text-[var(--color-primary)]">
                              <FaChevronDown size={14} />
                            </div>
                          </div>
                        )}
                        {!isEditingReport && allLabReportsHistory.length > 0 && (
                          <button
                            type="button"
                            onClick={handleEditReportClick}
                            className="p-2.5 rounded-lg text-sm bg-[var(--color-primary-bg-subtle)] text-[var(--color-primary)] hover:bg-[var(--color-primary-bg)] hover:text-[var(--color-text-on-primary)] transition-all duration-200 cursor-pointer"
                            title="Edit this report"
                          >
                            <FaPencilAlt />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleOpenAddReportModal}
                          className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[var(--color-primary)] text-[var(--color-text-on-primary)] hover:bg-[var(--color-primary-hover)] shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer w-full sm:w-auto"
                        >
                          <Plus size={16} />
                          <span>Add Lab Report</span>
                        </button>
                      </div>
                    </div>

                    {allLabReportsHistory.length === 0 ? (
                      <div className="text-center py-16 px-4 bg-[var(--color-bg-app)] rounded-2xl border-2 border-dashed border-[var(--color-border-default)]">
                        <div className="mx-auto w-16 h-16 rounded-full bg-[var(--color-primary-bg-subtle)] flex items-center justify-center text-[var(--color-primary)] mb-4 shadow-sm">
                          <FaFileMedicalAlt className="h-8 w-8" />
                        </div>
                        <h3 className="text-xl font-bold font-[var(--font-primary)] text-[var(--color-text-strong)]">
                          No Lab Reports Uploaded
                        </h3>
                        <p className="mt-2 text-sm text-[var(--color-text-default)] max-w-md mx-auto">
                          The patient has not uploaded any diagnostic lab reports yet. As their nutritionist, you can upload lab documents and record biomarker test metrics on their behalf.
                        </p>
                        <div className="mt-6">
                          <button
                            type="button"
                            onClick={handleOpenAddReportModal}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-[var(--color-primary)] text-[var(--color-text-on-primary)] hover:bg-[var(--color-primary-hover)] shadow-md hover:shadow-lg transition-all duration-200 cursor-pointer"
                          >
                            <Plus size={16} />
                            <span>Upload Patient Lab Report</span>
                          </button>
                        </div>
                      </div>
                    ) : loadingReport ? (
                      <div className="flex justify-center items-center py-10">
                        <FaSpinner className="animate-spin text-4xl text-[var(--color-primary)]" />
                      </div>
                    ) : (
                      <div className="space-y-8">
                        {!isEditingReport && allLabReportsHistory.length > 0 && (
                          <PatientLabVisuals reports={allLabReportsHistory} />
                        )}

                        {(isEditingReport ? [editableReport] : labReports).map((report) => (
                          <div key={report.id || "report-view"} className="bg-[var(--color-bg-app)] p-5 sm:p-6 rounded-2xl border-2 border-[var(--color-border-default)] shadow-sm space-y-6">
                            {/* Card Header */}
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-4 border-b-2 border-dashed border-[var(--color-border-default)] gap-3">
                              <div className="flex items-center gap-3">
                                <span className="p-2 rounded-lg bg-[var(--color-primary-bg-subtle)] text-[var(--color-primary)]">
                                  <FaFileMedicalAlt size={18} />
                                </span>
                                {isEditingReport ? (
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm font-bold text-[var(--color-text-strong)]">Report Date:</span>
                                    <input
                                      type="date"
                                      value={editableReport.report_date || ""}
                                      max={new Date().toISOString().split("T")[0]}
                                      onChange={(e) => handleReportInputChange("report_date", e.target.value)}
                                      className="bg-[var(--color-bg-surface)] border border-[var(--color-border-default)] rounded-lg px-2.5 py-1 text-sm font-semibold text-[var(--color-text-strong)] focus:outline-none focus:border-[var(--color-primary)]"
                                    />
                                  </div>
                                ) : (
                                  <h4 className="text-lg font-bold font-[var(--font-secondary)] text-[var(--color-text-strong)]">
                                    Report Date: {new Date(report.report_date + 'T00:00:00').toLocaleDateString()}
                                  </h4>
                                )}
                              </div>

                              {/* Document Action / Status */}
                              <div className="flex items-center gap-2 flex-wrap">
                                {report.report_file && !isEditingReport && (
                                  <a
                                    href={report.report_file}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    download
                                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--color-primary-bg-subtle)] text-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-white transition-all shadow-sm"
                                  >
                                    <FileDown size={14} />
                                    <span>Download Report File</span>
                                  </a>
                                )}
                                {!report.report_file && !isEditingReport && (
                                  <button
                                    type="button"
                                    onClick={handleEditReportClick}
                                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--color-bg-surface)] border border-[var(--color-border-default)] text-[var(--color-text-muted)] hover:text-[var(--color-primary)] transition-all cursor-pointer"
                                  >
                                    <UploadCloud size={14} />
                                    <span>+ Attach Document</span>
                                  </button>
                                )}
                                {!isEditingReport && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteReport(report.id)}
                                    className="p-2 rounded-lg text-xs text-[var(--color-text-muted)] hover:text-[var(--color-danger-text)] hover:bg-[var(--color-danger-bg-subtle)] transition-all cursor-pointer"
                                    title="Delete this lab report"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Document Upload section in Edit Mode */}
                            {isEditingReport && (
                              <div className="p-4 bg-[var(--color-bg-surface)] border border-[var(--color-border-default)] rounded-xl space-y-2">
                                <label className="block text-xs font-bold text-[var(--color-text-strong)] uppercase tracking-wider">
                                  {report.report_file ? "Replace Report Document (PDF / Image)" : "Upload Report Document (PDF / Image)"}
                                </label>
                                <div className="flex items-center gap-3 flex-wrap">
                                  <input
                                    type="file"
                                    id="edit-report-file-input"
                                    accept=".pdf,image/png,image/jpeg,image/webp"
                                    onChange={handleEditReportFileChange}
                                    className="hidden"
                                  />
                                  <label
                                    htmlFor="edit-report-file-input"
                                    className="flex items-center gap-2 px-4 py-2 bg-[var(--color-bg-app)] border-2 border-dashed border-[var(--color-border-default)] hover:border-[var(--color-primary)] rounded-lg text-xs font-semibold text-[var(--color-primary)] cursor-pointer transition-all"
                                  >
                                    <UploadCloud size={15} />
                                    <span>{editReportFile ? "Change Chosen File" : report.report_file ? "Choose New File to Replace" : "Browse File to Attach"}</span>
                                  </label>
                                  {editReportFile && (
                                    <div className="flex items-center gap-2 text-xs font-semibold text-[var(--color-text-strong)] bg-[var(--color-primary-bg-subtle)] px-3 py-1.5 rounded-lg">
                                      <FileText size={14} className="text-[var(--color-primary)]" />
                                      <span className="truncate max-w-xs">{editReportFile.name}</span>
                                      <button
                                        type="button"
                                        onClick={() => setEditReportFile(null)}
                                        className="text-[var(--color-text-muted)] hover:text-[var(--color-danger-text)] ml-1"
                                      >
                                        <X size={14} />
                                      </button>
                                    </div>
                                  )}
                                  {report.report_file && !editReportFile && (
                                    <span className="text-xs text-[var(--color-text-muted)]">
                                      Current document attached.
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}

                            {/* Biomarker cards grid */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                              {Object.entries(report)
                                .filter(([key]) => !["id", "user", "report_date", "report_file"].includes(key))
                                .map(([key, value]) => {
                                  const fieldMeta = LAB_FIELD_META[key];
                                  const labelText = fieldMeta?.label || key.replace(/_/g, " ");
                                  const unitText = fieldMeta?.unit ? ` (${fieldMeta.unit})` : "";

                                  return (
                                    <ContentCard key={key} className="bg-[var(--color-bg-surface)]">
                                      <p className="text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider">
                                        {labelText}{unitText}
                                      </p>
                                      {isEditingReport ? (
                                        <input
                                          type="number"
                                          step="any"
                                          value={editableReport[key] ?? ""}
                                          placeholder={fieldMeta?.placeholder || ""}
                                          onChange={(e) => handleReportInputChange(key, e.target.value)}
                                          className="text-2xl font-bold text-[var(--color-text-strong)] mt-1 bg-transparent w-full focus:outline-none border-b border-[var(--color-border-default)] focus:border-[var(--color-primary)]"
                                        />
                                      ) : (
                                        <p className="text-2xl font-bold text-[var(--color-text-strong)] mt-1">
                                          {value !== null && value !== undefined && value !== "" ? `${value}${fieldMeta?.unit ? ` ${fieldMeta.unit}` : ""}` : "—"}
                                        </p>
                                      )}
                                    </ContentCard>
                                  );
                                })}
                            </div>

                            {/* Save/Cancel controls for Lab Report in Edit Mode */}
                            {isEditingReport && (
                              <div className="flex justify-between items-center mt-6 gap-3 border-t-2 border-dashed border-[var(--color-border-default)] pt-4">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteReport(editableReport.id)}
                                  disabled={isSavingReport}
                                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg font-semibold text-xs text-[var(--color-danger-text)] hover:bg-[var(--color-danger-bg-subtle)] transition-all cursor-pointer"
                                >
                                  <Trash2 size={14} /> Delete Report
                                </button>
                                <div className="flex items-center gap-3">
                                  <button
                                    type="button"
                                    onClick={handleCancelReportEdit}
                                    disabled={isSavingReport}
                                    className="flex items-center gap-2 px-4 py-2 rounded-lg font-semibold text-sm bg-[var(--color-bg-interactive-subtle)] text-[var(--color-text-default)] hover:bg-opacity-80 transition-all cursor-pointer"
                                  >
                                    <FaTimes /> Cancel
                                  </button>
                                  <button
                                    type="button"
                                    onClick={handleSaveReport}
                                    disabled={isSavingReport}
                                    className="flex items-center justify-center gap-2 px-4 py-2 w-28 rounded-lg font-semibold text-sm bg-[var(--color-success-bg)] text-[var(--color-success-text)] hover:bg-[var(--color-success-bg-hover)] disabled:opacity-50 transition-all cursor-pointer"
                                  >
                                    {isSavingReport ? <FaSpinner className="animate-spin" /> : <FaSave />} Save
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                {/* Other tabs remain the same logically, just with updated styling where applicable */}
                {activeTab === "meals" && (
                  <div>
                    <h2 className="text-2xl font-bold font-[var(--font-secondary)] text-[var(--color-text-strong)] mb-6">
                      Patient Meal Log
                    </h2>
                    <div className="mb-6 flex items-center gap-4 flex-wrap">
                      <label
                        htmlFor="mealDate"
                        className="text-sm font-semibold text-[var(--color-text-default)]"
                      >
                        Filter by Date:
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          id="mealDate"
                          type="date"
                          value={selectedMealDate}
                          onChange={handleMealSearchByDate}
                          max={new Date().toISOString().split("T")[0]}
                          className="bg-[var(--color-bg-app)] border-2 border-[var(--color-border-default)] rounded-md p-2 text-[var(--color-text-strong)] focus:ring-2 focus:ring-[var(--color-primary)]/50 focus:border-[var(--color-primary)] outline-none transition-all"
                        />
                        {selectedMealDate && (
                          <button
                            type="button"
                            onClick={handleClearMealDateFilter}
                            className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-md bg-[var(--color-bg-interactive-subtle)] text-[var(--color-text-default)] hover:bg-[var(--color-danger-bg-subtle)] hover:text-[var(--color-danger-text)] border border-[var(--color-border-default)] transition-all cursor-pointer"
                            title="Clear date filter"
                          >
                            <FaTimes className="w-3.5 h-3.5" />
                            <span>Clear Filter</span>
                          </button>
                        )}
                      </div>
                      {isSearchingMeals && (
                        <FaSpinner className="animate-spin text-[var(--color-primary)]" />
                      )}
                    </div>
                    {isLoadingMeals && sortedMealDates.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-16 bg-[var(--color-bg-app)] rounded-xl border border-dashed border-[var(--color-border-default)]">
                        <FaSpinner className="animate-spin text-2xl text-[var(--color-primary)] mb-2" />
                        <p className="text-sm font-medium text-[var(--color-text-muted)]">Loading meal log and hydration history...</p>
                      </div>
                    ) : sortedMealDates.length > 0 ? (
                      <>
                        <div className="space-y-4">
                          {currentMealDays.map((date) => {
                            const mealsForDay = mealGroups[date] || [];
                            const waterForDay = waterGroups[date] || [];
                            const totalWaterDayMl = waterForDay.reduce((sum, item) => sum + (parseFloat(item.amount_ml) || 0), 0);
                            const isActive = activeLogDate === date;
                            const localDate = new Date(date);
                            const year = localDate.getFullYear();
                            const month = String(localDate.getMonth() + 1).padStart(2, '0');
                            const day = String(localDate.getDate()).padStart(2, '0');
                            const formattedDateForKey = `${year}-${month}-${day}`;
                            const summary = dailySummaries[formattedDateForKey];
                            const isLoadingSummary =
                              loadingSummaries[formattedDateForKey];
                            const waterStatMl = summary?.water_ml != null ? summary.water_ml : totalWaterDayMl;
                            const recommendedWaterMl = targetNutrients?.water?.recommended_ml || 2500;
                            const dayTarget = getTargetForDate(date);
                            const dayWaterTargetMl = dayTarget?.water_ml || recommendedWaterMl;
                            const safeSummary = summary || {
                              calories: 0,
                              protein: 0,
                              carbs: 0,
                              fats: 0,
                              sugar: 0,
                              fiber: 0,
                              water_ml: waterStatMl,
                            };

                            return (
                              <div
                                key={date}
                                className="border-2 bg-[var(--color-bg-surface)] rounded-xl shadow-sm transition-all duration-300 hover:shadow-lg hover:border-[var(--color-primary)]/50"
                              >
                                <button
                                  onClick={() => handleLogDateClick(date)}
                                  className="w-full flex justify-between items-center p-4 text-left"
                                >
                                  <div className="flex items-center gap-4">
                                    <CalendarCheck
                                      className={`text-xl shrink-0 ${isActive
                                          ? "text-[var(--color-primary)]"
                                          : "text-[var(--color-text-muted)]"
                                        }`}
                                    />
                                    <h3 className="font-bold font-[var(--font-primary)] text-lg text-left text-[var(--color-text-strong)]">
                                      {date}
                                    </h3>
                                  </div>
                                  <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap justify-end">
                                    <span className="hidden sm:inline-block bg-[var(--color-bg-app)] border-2 border-[var(--color-border-default)] text-[var(--color-text-default)] text-xs font-bold px-2.5 py-1 rounded-full">
                                      {mealsForDay.length} {mealsForDay.length === 1 ? "meal" : "meals"}
                                    </span>
                                    {dayWaterTargetMl > 0 ? (
                                      <span className="inline-flex items-center gap-1.5 bg-cyan-500/10 border-2 border-cyan-500/25 text-xs font-bold px-2.5 py-1 rounded-full">
                                        <Droplets size={12} className="text-cyan-500 shrink-0" />
                                        <span className="text-[var(--color-text-strong)]">
                                          {dayWaterTargetMl >= 1000 ? (waterStatMl / 1000).toFixed(1) : waterStatMl}
                                        </span>
                                        <span className="text-[var(--color-text-muted)] font-normal">/</span>
                                        <span className="text-cyan-600 dark:text-cyan-400">
                                          {dayWaterTargetMl >= 1000 ? `${(dayWaterTargetMl / 1000).toFixed(1)} L` : `${dayWaterTargetMl} ml`}
                                        </span>
                                      </span>
                                    ) : waterStatMl > 0 ? (
                                      <span className="inline-flex items-center gap-1.5 bg-cyan-500/10 border-2 border-cyan-500/25 text-cyan-600 dark:text-cyan-400 text-xs font-bold px-2.5 py-1 rounded-full">
                                        <Droplets size={12} />
                                        {waterStatMl >= 1000 ? `${(waterStatMl / 1000).toFixed(1)} L` : `${waterStatMl} ml`}
                                      </span>
                                    ) : null}
                                    {dayTarget && dayTarget.calories > 0 && (
                                      <span className="inline-flex items-center gap-1.5 bg-orange-500/10 border-2 border-orange-500/25 text-xs font-bold px-2.5 py-1 rounded-full">
                                        <Flame size={12} className="text-orange-500 shrink-0" />
                                        <span className="text-[var(--color-text-strong)]">{Math.round(safeSummary.calories || 0)}</span>
                                        <span className="text-[var(--color-text-muted)] font-normal">/</span>
                                        <span className="text-orange-600 dark:text-orange-400">{dayTarget.calories} kcal</span>
                                      </span>
                                    )}
                                    <FaChevronDown
                                      className={`transform transition-transform duration-300 text-[var(--color-text-muted)] ${isActive
                                          ? "rotate-180 text-[var(--color-primary)]"
                                          : ""
                                        }`}
                                    />
                                  </div>
                                </button>
                                <div
                                  className={`${isActive ? "max-h-[3000px]" : "max-h-0"
                                    } overflow-hidden transition-[max-height,padding] duration-700 ease-in-out`}
                                >
                                  <div className="pb-4 px-4">
                                    <div className="border-t-2 border-dashed border-[var(--color-border-default)] pt-4">
                                      {isLoadingSummary ? (
                                        <div className="flex justify-center p-4">
                                          <FaSpinner className="animate-spin text-2xl text-[var(--color-primary)]" />
                                        </div>
                                      ) : (summary || dayTarget) ? (
                                        <div className="mb-4 p-4 bg-[var(--color-bg-app)] border-2 border-[var(--color-border-default)] rounded-xl">
                                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3 pb-2.5 border-b border-[var(--color-border-default)]/60">
                                            <div>
                                              <h4 className="text-sm font-bold text-[var(--color-text-strong)] flex items-center gap-2">
                                                <span>Daily Nutritional & Hydration Summary</span>
                                                <span className="text-xs text-[var(--color-text-muted)] font-normal">({date})</span>
                                              </h4>
                                              <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                                                Actual intake vs daily target goals from diet plan
                                              </p>
                                            </div>
                                            {dayTarget && (
                                              <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20 flex items-center gap-1.5">
                                                  <Target size={12} />
                                                  {dayTarget.planLabel}
                                                </span>
                                                {dayTarget.calories > 0 && (
                                                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[var(--color-bg-surface)] text-[var(--color-text-strong)] border border-[var(--color-border-default)] flex items-center gap-1.5">
                                                    <Flame size={12} className="text-orange-500 shrink-0" />
                                                    <span>Consumed: <strong className="text-[var(--color-primary)]">{Math.round(safeSummary.calories || 0)}</strong> / Target: {dayTarget.calories} kcal</span>
                                                    <span className="text-[var(--color-text-muted)] font-normal">({Math.round(((safeSummary.calories || 0) / dayTarget.calories) * 100)}%)</span>
                                                  </span>
                                                )}
                                                {dayWaterTargetMl > 0 && (
                                                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[var(--color-bg-surface)] text-[var(--color-text-strong)] border border-[var(--color-border-default)] flex items-center gap-1.5">
                                                    <Droplets size={12} className="text-cyan-500 shrink-0" />
                                                    <span>Water: <strong className="text-cyan-600 dark:text-cyan-400">{dayWaterTargetMl >= 1000 ? (waterStatMl / 1000).toFixed(1) : waterStatMl}</strong> / {dayWaterTargetMl >= 1000 ? `${(dayWaterTargetMl / 1000).toFixed(1)} L` : `${dayWaterTargetMl} ml`}</span>
                                                    <span className="text-[var(--color-text-muted)] font-normal">({Math.round((waterStatMl / dayWaterTargetMl) * 100)}%)</span>
                                                  </span>
                                                )}
                                              </div>
                                            )}
                                          </div>

                                          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
                                            {/* 1. Calories */}
                                            <div className="text-center p-2.5 rounded-lg bg-[var(--color-stat-1-bg)] border border-[var(--color-border-default)]/40 flex flex-col justify-between">
                                              <div>
                                                <p className="text-xs text-[var(--color-text-muted)] font-medium">Calories</p>
                                                <p className="font-bold text-lg text-[var(--color-primary)]">
                                                  {Math.round(safeSummary.calories || 0)}{" "}
                                                  <span className="text-xs font-normal text-[var(--color-text-muted)]">kcal</span>
                                                </p>
                                              </div>
                                              {dayTarget && dayTarget.calories > 0 && (
                                                <div className="mt-1.5 pt-1.5 border-t border-[var(--color-border-default)]/60 text-[11px]">
                                                  <div className="flex justify-between items-center text-[var(--color-text-muted)]">
                                                    <span>Target:</span>
                                                    <span className="font-bold text-[var(--color-text-strong)]">{dayTarget.calories}</span>
                                                  </div>
                                                  <div className="w-full bg-[var(--color-border-default)]/50 h-1.5 rounded-full mt-1 overflow-hidden">
                                                    <div
                                                      className="bg-[var(--color-primary)] h-full rounded-full transition-all duration-300"
                                                      style={{ width: `${Math.min(100, Math.round(((safeSummary.calories || 0) / dayTarget.calories) * 100))}%` }}
                                                    />
                                                  </div>
                                                  <div className="flex justify-between items-center text-[10px] text-[var(--color-text-muted)] mt-0.5">
                                                    <span>{Math.round(((safeSummary.calories || 0) / dayTarget.calories) * 100)}%</span>
                                                    <span className={safeSummary.calories > dayTarget.calories ? "text-amber-500 font-semibold" : "text-emerald-500 font-semibold"}>
                                                      {safeSummary.calories > dayTarget.calories ? `+${Math.round(safeSummary.calories - dayTarget.calories)}` : `${Math.round(safeSummary.calories - dayTarget.calories)}`}
                                                    </span>
                                                  </div>
                                                </div>
                                              )}
                                            </div>

                                            {/* 2. Protein */}
                                            <div className="text-center p-2.5 rounded-lg bg-[var(--color-stat-2-bg)] border border-[var(--color-border-default)]/40 flex flex-col justify-between">
                                              <div>
                                                <p className="text-xs text-[var(--color-text-muted)] font-medium">Protein</p>
                                                <p className="font-bold text-lg text-[var(--color-text-strong)]">
                                                  {Math.round(safeSummary.protein || 0)}g
                                                </p>
                                              </div>
                                              {dayTarget && dayTarget.protein > 0 && (
                                                <div className="mt-1.5 pt-1.5 border-t border-[var(--color-border-default)]/60 text-[11px]">
                                                  <div className="flex justify-between items-center text-[var(--color-text-muted)]">
                                                    <span>Target:</span>
                                                    <span className="font-bold text-[var(--color-text-strong)]">{dayTarget.protein}g</span>
                                                  </div>
                                                  <div className="w-full bg-[var(--color-border-default)]/50 h-1.5 rounded-full mt-1 overflow-hidden">
                                                    <div
                                                      className="bg-indigo-500 h-full rounded-full transition-all duration-300"
                                                      style={{ width: `${Math.min(100, Math.round(((safeSummary.protein || 0) / dayTarget.protein) * 100))}%` }}
                                                    />
                                                  </div>
                                                  <div className="flex justify-between items-center text-[10px] text-[var(--color-text-muted)] mt-0.5">
                                                    <span>{Math.round(((safeSummary.protein || 0) / dayTarget.protein) * 100)}%</span>
                                                    <span className={safeSummary.protein >= dayTarget.protein ? "text-emerald-500 font-semibold" : "text-amber-500 font-semibold"}>
                                                      {safeSummary.protein >= dayTarget.protein ? `+${Math.round(safeSummary.protein - dayTarget.protein)}g` : `${Math.round(safeSummary.protein - dayTarget.protein)}g`}
                                                    </span>
                                                  </div>
                                                </div>
                                              )}
                                            </div>

                                            {/* 3. Carbs */}
                                            <div className="text-center p-2.5 rounded-lg bg-[var(--color-stat-3-bg)] border border-[var(--color-border-default)]/40 flex flex-col justify-between">
                                              <div>
                                                <p className="text-xs text-[var(--color-text-muted)] font-medium">Carbs</p>
                                                <p className="font-bold text-lg text-[var(--color-text-strong)]">
                                                  {Math.round(safeSummary.carbs || 0)}g
                                                </p>
                                              </div>
                                              {dayTarget && dayTarget.carbs > 0 && (
                                                <div className="mt-1.5 pt-1.5 border-t border-[var(--color-border-default)]/60 text-[11px]">
                                                  <div className="flex justify-between items-center text-[var(--color-text-muted)]">
                                                    <span>Target:</span>
                                                    <span className="font-bold text-[var(--color-text-strong)]">{dayTarget.carbs}g</span>
                                                  </div>
                                                  <div className="w-full bg-[var(--color-border-default)]/50 h-1.5 rounded-full mt-1 overflow-hidden">
                                                    <div
                                                      className="bg-amber-500 h-full rounded-full transition-all duration-300"
                                                      style={{ width: `${Math.min(100, Math.round(((safeSummary.carbs || 0) / dayTarget.carbs) * 100))}%` }}
                                                    />
                                                  </div>
                                                  <div className="flex justify-between items-center text-[10px] text-[var(--color-text-muted)] mt-0.5">
                                                    <span>{Math.round(((safeSummary.carbs || 0) / dayTarget.carbs) * 100)}%</span>
                                                    <span className={safeSummary.carbs > dayTarget.carbs ? "text-amber-500 font-semibold" : "text-emerald-500 font-semibold"}>
                                                      {safeSummary.carbs > dayTarget.carbs ? `+${Math.round(safeSummary.carbs - dayTarget.carbs)}g` : `${Math.round(safeSummary.carbs - dayTarget.carbs)}g`}
                                                    </span>
                                                  </div>
                                                </div>
                                              )}
                                            </div>

                                            {/* 4. Fats */}
                                            <div className="text-center p-2.5 rounded-lg bg-[var(--color-stat-4-bg)] border border-[var(--color-border-default)]/40 flex flex-col justify-between">
                                              <div>
                                                <p className="text-xs text-[var(--color-text-muted)] font-medium">Fats</p>
                                                <p className="font-bold text-lg text-[var(--color-text-strong)]">
                                                  {Math.round(safeSummary.fats || 0)}g
                                                </p>
                                              </div>
                                              {dayTarget && dayTarget.fats > 0 && (
                                                <div className="mt-1.5 pt-1.5 border-t border-[var(--color-border-default)]/60 text-[11px]">
                                                  <div className="flex justify-between items-center text-[var(--color-text-muted)]">
                                                    <span>Target:</span>
                                                    <span className="font-bold text-[var(--color-text-strong)]">{dayTarget.fats}g</span>
                                                  </div>
                                                  <div className="w-full bg-[var(--color-border-default)]/50 h-1.5 rounded-full mt-1 overflow-hidden">
                                                    <div
                                                      className="bg-rose-500 h-full rounded-full transition-all duration-300"
                                                      style={{ width: `${Math.min(100, Math.round(((safeSummary.fats || 0) / dayTarget.fats) * 100))}%` }}
                                                    />
                                                  </div>
                                                  <div className="flex justify-between items-center text-[10px] text-[var(--color-text-muted)] mt-0.5">
                                                    <span>{Math.round(((safeSummary.fats || 0) / dayTarget.fats) * 100)}%</span>
                                                    <span className={safeSummary.fats > dayTarget.fats ? "text-amber-500 font-semibold" : "text-emerald-500 font-semibold"}>
                                                      {safeSummary.fats > dayTarget.fats ? `+${Math.round(safeSummary.fats - dayTarget.fats)}g` : `${Math.round(safeSummary.fats - dayTarget.fats)}g`}
                                                    </span>
                                                  </div>
                                                </div>
                                              )}
                                            </div>

                                            {/* 5. Sugar */}
                                            <div className="text-center p-2.5 rounded-lg bg-[var(--color-accent-1-bg-subtle)] border border-[var(--color-border-default)]/40 flex flex-col justify-between">
                                              <div>
                                                <p className="text-xs text-[var(--color-text-muted)] font-medium">Sugar</p>
                                                <p className="font-bold text-lg text-[var(--color-text-strong)]">
                                                  {Math.round(safeSummary.sugar || 0)}g
                                                </p>
                                              </div>
                                              {dayTarget && dayTarget.sugar > 0 && (
                                                <div className="mt-1.5 pt-1.5 border-t border-[var(--color-border-default)]/60 text-[11px]">
                                                  <div className="flex justify-between items-center text-[var(--color-text-muted)]">
                                                    <span>Target:</span>
                                                    <span className="font-bold text-[var(--color-text-strong)]">{dayTarget.sugar}g</span>
                                                  </div>
                                                  <div className="w-full bg-[var(--color-border-default)]/50 h-1.5 rounded-full mt-1 overflow-hidden">
                                                    <div
                                                      className="bg-pink-500 h-full rounded-full transition-all duration-300"
                                                      style={{ width: `${Math.min(100, Math.round(((safeSummary.sugar || 0) / dayTarget.sugar) * 100))}%` }}
                                                    />
                                                  </div>
                                                  <div className="flex justify-between items-center text-[10px] text-[var(--color-text-muted)] mt-0.5">
                                                    <span>{Math.round(((safeSummary.sugar || 0) / dayTarget.sugar) * 100)}%</span>
                                                    <span className={safeSummary.sugar > dayTarget.sugar ? "text-rose-500 font-semibold" : "text-emerald-500 font-semibold"}>
                                                      {safeSummary.sugar > dayTarget.sugar ? `+${Math.round(safeSummary.sugar - dayTarget.sugar)}g` : `${Math.round(safeSummary.sugar - dayTarget.sugar)}g`}
                                                    </span>
                                                  </div>
                                                </div>
                                              )}
                                            </div>

                                            {/* 6. Fiber */}
                                            <div className="text-center p-2.5 rounded-lg bg-[var(--color-accent-2-bg-subtle)] border border-[var(--color-border-default)]/40 flex flex-col justify-between">
                                              <div>
                                                <p className="text-xs text-[var(--color-text-muted)] font-medium">Fiber</p>
                                                <p className="font-bold text-lg text-[var(--color-text-strong)]">
                                                  {Math.round(safeSummary.fiber || 0)}g
                                                </p>
                                              </div>
                                              {dayTarget && dayTarget.fiber > 0 && (
                                                <div className="mt-1.5 pt-1.5 border-t border-[var(--color-border-default)]/60 text-[11px]">
                                                  <div className="flex justify-between items-center text-[var(--color-text-muted)]">
                                                    <span>Target:</span>
                                                    <span className="font-bold text-[var(--color-text-strong)]">{dayTarget.fiber}g</span>
                                                  </div>
                                                  <div className="w-full bg-[var(--color-border-default)]/50 h-1.5 rounded-full mt-1 overflow-hidden">
                                                    <div
                                                      className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                                                      style={{ width: `${Math.min(100, Math.round(((safeSummary.fiber || 0) / dayTarget.fiber) * 100))}%` }}
                                                    />
                                                  </div>
                                                  <div className="flex justify-between items-center text-[10px] text-[var(--color-text-muted)] mt-0.5">
                                                    <span>{Math.round(((safeSummary.fiber || 0) / dayTarget.fiber) * 100)}%</span>
                                                    <span className={safeSummary.fiber >= dayTarget.fiber ? "text-emerald-500 font-semibold" : "text-amber-500 font-semibold"}>
                                                      {safeSummary.fiber >= dayTarget.fiber ? `+${Math.round(safeSummary.fiber - dayTarget.fiber)}g` : `${Math.round(safeSummary.fiber - dayTarget.fiber)}g`}
                                                    </span>
                                                  </div>
                                                </div>
                                              )}
                                            </div>

                                            {/* 7. Water */}
                                            <div className="text-center p-2.5 rounded-lg bg-cyan-500/10 border border-cyan-500/20 col-span-2 sm:col-span-1 flex flex-col justify-between">
                                              <div>
                                                <p className="text-xs text-cyan-600 dark:text-cyan-400 font-medium flex items-center justify-center gap-1">
                                                  <Droplets size={12} /> Water
                                                </p>
                                                <p className="font-bold text-lg text-cyan-600 dark:text-cyan-400">
                                                  {waterStatMl >= 1000 ? `${(waterStatMl / 1000).toFixed(1)} L` : `${waterStatMl} ml`}
                                                </p>
                                              </div>
                                              {dayWaterTargetMl > 0 && (
                                                <div className="mt-1.5 pt-1.5 border-t border-cyan-500/20 text-[11px]">
                                                  <div className="flex justify-between items-center text-[var(--color-text-muted)]">
                                                    <span>Target:</span>
                                                    <span className="font-bold text-cyan-600 dark:text-cyan-400">
                                                      {dayWaterTargetMl >= 1000 ? `${(dayWaterTargetMl / 1000).toFixed(1)} L` : `${dayWaterTargetMl} ml`}
                                                    </span>
                                                  </div>
                                                  <div className="w-full bg-[var(--color-border-default)]/50 h-1.5 rounded-full mt-1 overflow-hidden">
                                                    <div
                                                      className="bg-cyan-500 h-full rounded-full transition-all duration-300"
                                                      style={{ width: `${Math.min(100, Math.round((waterStatMl / dayWaterTargetMl) * 100))}%` }}
                                                    />
                                                  </div>
                                                  <div className="flex justify-between items-center text-[10px] text-[var(--color-text-muted)] mt-0.5">
                                                    <span>{Math.round((waterStatMl / dayWaterTargetMl) * 100)}%</span>
                                                    <span className={waterStatMl >= dayWaterTargetMl ? "text-emerald-500 font-semibold" : "text-cyan-600 dark:text-cyan-400 font-semibold"}>
                                                      {waterStatMl >= dayWaterTargetMl ? "Goal Met" : `-${Math.round(dayWaterTargetMl - waterStatMl)} ml`}
                                                    </span>
                                                  </div>
                                                </div>
                                              )}
                                            </div>
                                          </div>
                                        </div>
                                      ) : null}

                                      {/* ── DAILY WATER INTAKE SECTION ── */}
                                      <div className="mb-5 p-4 rounded-xl bg-gradient-to-r from-cyan-500/10 via-sky-500/5 to-transparent border-2 border-cyan-500/20">
                                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-2">
                                          <div className="flex items-center gap-2.5">
                                            <div className="p-2.5 rounded-xl bg-cyan-500/15 text-cyan-500 shrink-0">
                                              <Droplets size={20} />
                                            </div>
                                            <div>
                                              <h4 className="text-sm font-bold text-[var(--color-text-strong)] flex items-center gap-2">
                                                Water & Hydration Log
                                                {waterForDay.length > 0 && (
                                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-600 dark:text-cyan-400">
                                                    {waterForDay.length} {waterForDay.length === 1 ? "entry" : "entries"}
                                                  </span>
                                                )}
                                              </h4>
                                              <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                                                Total water logged: <strong className="text-cyan-600 dark:text-cyan-400">{waterStatMl} ml</strong> ({waterStatMl >= 1000 ? `${(waterStatMl / 1000).toFixed(2)} liters` : `${waterStatMl} ml`})
                                                {waterStatMl > 0 && ` • ~${Math.round(waterStatMl / 250)} glasses (250ml each)`}
                                              </p>
                                            </div>
                                          </div>
                                          {dayWaterTargetMl > 0 && (
                                            <div className="text-right shrink-0">
                                              <span className="text-xs text-[var(--color-text-muted)]">
                                                Goal: <strong className="text-[var(--color-text-strong)]">{dayWaterTargetMl} ml</strong>
                                              </span>
                                              <p className="text-[11px] text-cyan-600 dark:text-cyan-400 font-semibold">
                                                {Math.round((waterStatMl / dayWaterTargetMl) * 100)}% achieved
                                              </p>
                                            </div>
                                          )}
                                        </div>

                                        {/* Hydration progress bar */}
                                        {dayWaterTargetMl > 0 && (
                                          <div className="w-full bg-[var(--color-bg-app)] rounded-full h-2.5 overflow-hidden border border-[var(--color-border-default)] mt-2">
                                            <div
                                              className="bg-gradient-to-r from-cyan-500 to-sky-400 h-2.5 rounded-full transition-all duration-500"
                                              style={{ width: `${Math.min(100, Math.round((waterStatMl / dayWaterTargetMl) * 100))}%` }}
                                            />
                                          </div>
                                        )}

                                        {/* Detailed water entries chips */}
                                        {waterForDay.length > 0 ? (
                                          <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 pt-2.5 border-t border-cyan-500/15">
                                            {waterForDay.map((wLog, wIdx) => (
                                              <div key={wLog.id || wIdx} className="flex items-center gap-2 p-2 rounded-lg bg-[var(--color-bg-surface)] border border-cyan-500/20 text-xs shadow-sm">
                                                <Droplets size={14} className="text-cyan-500 shrink-0" />
                                                <span className="font-bold text-[var(--color-text-strong)]">{wLog.amount_ml} ml</span>
                                                <span className="text-[11px] text-[var(--color-text-muted)] ml-auto">
                                                  ~{Math.round(wLog.amount_ml / 250)} gl
                                                </span>
                                              </div>
                                            ))}
                                          </div>
                                        ) : waterStatMl > 0 ? null : (
                                          <p className="text-xs text-[var(--color-text-muted)] italic mt-2">
                                            No water intake entries logged on this date.
                                          </p>
                                        )}
                                      </div>

                                      {/* ── PRESCRIBED DIET PLAN TARGET MEALS (ORDERED EARLY MORNING → BEDTIME) ── */}
                                      {dayTarget?.plannedMeals && dayTarget.plannedMeals.length > 0 && (
                                        <div className="mb-4 rounded-xl border border-orange-500/25 bg-gradient-to-br from-orange-500/[0.04] via-[var(--color-bg-app)] to-amber-500/[0.03] overflow-hidden shadow-xs">
                                          {/* Header bar */}
                                          <div className="p-3 bg-gradient-to-r from-orange-500/10 via-amber-500/5 to-transparent flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-b border-orange-500/20">
                                            <div className="flex items-center gap-2.5">
                                              <div className="p-1.5 rounded-lg bg-orange-500/15 text-orange-500 shrink-0">
                                                <Utensils size={15} />
                                              </div>
                                              <div>
                                                <div className="flex items-center gap-2">
                                                  <h4 className="text-xs font-bold text-[var(--color-text-strong)]">
                                                    Diet Plan Prescribed Meals
                                                  </h4>
                                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--color-primary)]/15 text-[var(--color-primary)] border border-[var(--color-primary)]/20">
                                                    {dayTarget.planLabel}
                                                  </span>
                                                </div>
                                                <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                                                  {dayTarget.plannedMeals.length} prescribed slots (Early Morning → Bedtime) • Target: <strong className="text-[var(--color-text-strong)]">{dayTarget.calories} kcal</strong> ({dayTarget.protein}g P • {dayTarget.carbs}g C • {dayTarget.fats}g F){dayWaterTargetMl > 0 ? ` • Water: ${dayWaterTargetMl >= 1000 ? `${(dayWaterTargetMl / 1000).toFixed(1)} L` : `${dayWaterTargetMl} ml`}` : ""}
                                                </p>
                                              </div>
                                            </div>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setTargetMealsModal({
                                                  date,
                                                  target: dayTarget,
                                                  consumedCalories: Math.round(safeSummary.calories || 0),
                                                  consumedWaterMl: waterStatMl,
                                                  waterTargetMl: dayWaterTargetMl,
                                                })
                                              }
                                              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-bg-surface)] hover:bg-[var(--color-primary)] hover:text-white border border-[var(--color-border-default)] text-xs font-semibold text-[var(--color-text-strong)] transition-all shadow-sm shrink-0"
                                            >
                                              <Utensils size={12} />
                                              <span>View In Detail ({dayTarget.plannedMeals.length})</span>
                                              <ArrowUpRight size={13} />
                                            </button>
                                          </div>

                                          {/* Prescribed meals slots grid: Early Morning, Breakfast, Lunch, Dinner, Bedtime */}
                                          <div className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
                                            {dayTarget.plannedMeals.map((pm, pmIdx) => {
                                              const slotKey = pm.slot?.toLowerCase().replace(/ /g, "-");
                                              const slotStyle = mealTypeStyles[slotKey] || "bg-[var(--color-primary)]/10 text-[var(--color-primary)]";
                                              const slotIcon = mealTypeIcons[slotKey] || <Utensils size={12} />;
                                              return (
                                                <div
                                                  key={pmIdx}
                                                  className="p-3 rounded-lg bg-[var(--color-bg-surface)] border border-[var(--color-border-default)] hover:border-[var(--color-primary)]/40 transition-all flex flex-col justify-between"
                                                >
                                                  <div>
                                                    <div className="flex items-center justify-between gap-1 mb-1.5">
                                                      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${slotStyle}`}>
                                                        {slotIcon}
                                                        <span>{pm.slot}</span>
                                                      </span>
                                                      <span className="text-[11px] font-bold text-orange-600 dark:text-orange-400">
                                                        {pm.calories} kcal
                                                      </span>
                                                    </div>
                                                    <p className="text-xs font-semibold text-[var(--color-text-strong)] line-clamp-2" title={pm.food_name}>
                                                      {pm.food_name}
                                                    </p>
                                                    {pm.quantity && (
                                                      <p className="text-[11px] text-[var(--color-text-muted)] mt-1">
                                                        Qty: <span className="text-[var(--color-text-default)] font-normal">{pm.quantity}</span>
                                                      </p>
                                                    )}
                                                  </div>
                                                  <div className="flex items-center gap-2 text-[10px] text-[var(--color-text-muted)] pt-2 mt-2 border-t border-[var(--color-border-default)]/60">
                                                    <span>P: <strong className="text-[var(--color-text-strong)]">{pm.protein}g</strong></span>
                                                    <span>C: <strong className="text-[var(--color-text-strong)]">{pm.carbs}g</strong></span>
                                                    <span>F: <strong className="text-[var(--color-text-strong)]">{pm.fats}g</strong></span>
                                                  </div>
                                                </div>
                                              );
                                            })}
                                          </div>
                                        </div>
                                      )}

                                      {/* ── MEALS SECTION ── */}
                                      {mealsForDay.length > 0 ? (
                                        <div className="overflow-x-auto">
                                          <div className="mb-2 flex items-center justify-between">
                                            <h4 className="text-sm font-semibold text-[var(--color-text-strong)]">
                                              Meal Entries ({mealsForDay.length})
                                            </h4>
                                          </div>
                                          <table className="min-w-full text-sm align-middle">
                                          <thead className="bg-[var(--color-bg-app)]">
                                            <tr>
                                              <th
                                                scope="col"
                                                className="py-3 pl-4 pr-3 text-left text-xs font-semibold  text-[var(--color-text-muted)] sm:pl-6"
                                              >
                                                Meal
                                              </th>
                                              <th
                                                scope="col"
                                                className="px-3 py-3 text-left text-xs font-semibold  text-[var(--color-text-muted)]"
                                              >
                                                Item
                                              </th>
                                              <th
                                                scope="col"
                                                className="px-3 py-3 text-center text-xs font-semibold  text-[var(--color-text-muted)]"
                                              >
                                                Qty
                                              </th>
                                              <th
                                                scope="col"
                                                className="px-3 py-3 text-center text-xs font-semibold  text-[var(--color-text-muted)]"
                                              >
                                                Calories
                                              </th>
                                              <th
                                                scope="col"
                                                className="px-3 py-3 text-center text-xs font-semibold  text-[var(--color-text-muted)]"
                                              >
                                                Time
                                              </th>
                                            </tr>
                                          </thead>
                                          <tbody>
                                            {[...mealsForDay]
                                              .sort((a, b) => {
                                                const rankA = getMealSlotRank(a.meal_type || "");
                                                const rankB = getMealSlotRank(b.meal_type || "");
                                                if (rankA !== rankB) return rankA - rankB;
                                                return new Date(a.consumed_at) - new Date(b.consumed_at);
                                              })
                                              .map((item) => (
                                                <tr
                                                  key={item.id}
                                                  className="transition-colors duration-200 hover:bg-[var(--color-bg-app)] border-b last:border-b-0 border-[var(--color-border-default)]"
                                                >
                                                  <td className="py-4 pl-4 pr-3 sm:pl-6">
                                                    <span
                                                      className={`inline-flex items-center gap-2 px-2.5 py-1 text-xs font-semibold rounded-full capitalize ${mealTypeStyles[
                                                        item.meal_type
                                                          ?.toLowerCase()
                                                          .replace(
                                                            / /g,
                                                            "-"
                                                          ) || "uncategorized"
                                                        ]
                                                        }`}
                                                    >
                                                      {
                                                        mealTypeIcons[
                                                        item.meal_type
                                                          ?.toLowerCase()
                                                          .replace(
                                                            / /g,
                                                            "-"
                                                          ) || "uncategorized"
                                                        ]
                                                      }{" "}
                                                      {item.meal_type?.replace(
                                                        /-/g,
                                                        " "
                                                      ) || "Uncategorized"}
                                                    </span>
                                                  </td>
                                                  <td className="px-3 py-4 font-semibold text-[var(--color-text-strong)]">
                                                    {item.food_name}
                                                  </td>
                                                  <td className="px-3 py-4 text-center text-[var(--color-text-default)]">
                                                    {item.quantity} {item.unit}
                                                  </td>
                                                  <td className="px-3 py-4 text-center text-[var(--color-text-default)]">
                                                    {item.calories}
                                                  </td>
                                                  <td className="px-3 py-4 text-center text-[var(--color-text-default)]">
                                                    {new Date(
                                                      item.consumed_at
                                                    ).toLocaleTimeString(
                                                      "en-IN",
                                                      {
                                                        hour: "2-digit",
                                                        minute: "2-digit",
                                                        hour12: true,
                                                      }
                                                    )}
                                                  </td>
                                                </tr>
                                              ))}
                                          </tbody>
                                        </table>
                                      </div>
                                    ) : (
                                      <div className="py-6 text-center bg-[var(--color-bg-app)] rounded-xl border border-dashed border-[var(--color-border-default)]">
                                        <p className="text-xs text-[var(--color-text-muted)]">
                                          No meals logged on this date.
                                        </p>
                                      </div>
                                    )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        {maxMealPage > 1 && (
                          <div className="flex justify-center items-center mt-8 gap-4">
                            <button
                              onClick={() =>
                                setMealCurrentPage((p) => Math.max(1, p - 1))
                              }
                              disabled={mealCurrentPage === 1}
                              className="px-4 py-2 rounded-md text-sm font-semibold transition bg-[var(--color-bg-interactive-subtle)] hover:bg-opacity-80 text-[var(--color-text-default)] disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              Previous
                            </button>
                            <span className="text-sm font-semibold text-[var(--color-text-default)]">
                              Page {mealCurrentPage} of {maxMealPage}
                            </span>
                            <button
                              onClick={() =>
                                setMealCurrentPage((p) =>
                                  Math.min(maxMealPage, p + 1)
                                )
                              }
                              disabled={mealCurrentPage === maxMealPage}
                              className="px-4 py-2 rounded-md text-sm font-semibold transition bg-[var(--color-bg-interactive-subtle)] hover:bg-opacity-80 text-[var(--color-text-default)] disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              Next
                            </button>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="text-center py-16 bg-[var(--color-bg-app)] rounded-xl border-2 border-dashed border-[var(--color-border-default)]">
                        <p className="text-[var(--color-text-default)]">
                          No meal logs recorded.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* ── WATER INTAKE TRACKING TAB (TC-042) ── */}
                {activeTab === "water" && (
                  <div className="space-y-6">
                    {/* Header & Date Filter Bar */}
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 p-5 rounded-2xl bg-[var(--color-bg-app)] border-2 border-[var(--color-border-default)] shadow-sm">
                      <div>
                        <h3 className="text-xl font-bold text-[var(--color-text-strong)] flex items-center gap-2">
                          <Droplets className="text-cyan-500" size={22} />
                          Patient Water Intake & Hydration Tracking
                        </h3>
                        <p className="text-xs sm:text-sm text-[var(--color-text-muted)] mt-1">
                          Monitor daily fluid consumption, track hydration targets, and inspect historical water intake logs.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-2 bg-[var(--color-bg-surface)] px-3 py-1.5 rounded-xl border border-[var(--color-border-default)]">
                          <Calendar size={15} className="text-[var(--color-text-muted)]" />
                          <input
                            type="date"
                            value={waterDateFilter}
                            onChange={(e) => setWaterDateFilter(e.target.value)}
                            className="bg-transparent text-xs sm:text-sm text-[var(--color-text-strong)] focus:outline-none"
                            title="Filter water logs by specific date"
                          />
                        </div>
                        {waterDateFilter && (
                          <button
                            type="button"
                            onClick={() => setWaterDateFilter("")}
                            className="text-xs px-2.5 py-1.5 rounded-lg bg-[var(--color-bg-interactive-subtle)] hover:bg-[var(--color-bg-interactive)] text-[var(--color-text-muted)] hover:text-[var(--color-text-strong)] transition-colors flex items-center gap-1 cursor-pointer"
                          >
                            <X size={13} /> Clear Date
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => fetchWaterLogsForPatient()}
                          className="p-2 rounded-xl bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-interactive)] border border-[var(--color-border-default)] text-[var(--color-text-muted)] hover:text-[var(--color-primary)] transition-colors cursor-pointer"
                          title="Refresh water logs"
                        >
                          <RefreshCw size={15} className={loadingWaterLogs ? "animate-spin" : ""} />
                        </button>
                      </div>
                    </div>

                    {/* Hydration Metric Overview Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div className="p-4 rounded-xl bg-[var(--color-bg-app)] border border-[var(--color-border-default)] shadow-sm">
                        <p className="text-xs font-medium text-[var(--color-text-muted)]">Daily Goal</p>
                        <p className="text-2xl font-bold text-cyan-600 dark:text-cyan-400 mt-1">
                          {dailyRecommendedWaterMl} ml
                        </p>
                        <span className="text-[11px] text-[var(--color-text-subtle)]">
                          ≈ {Math.round(dailyRecommendedWaterMl / 250)} glasses (250ml)
                        </span>
                      </div>

                      <div className="p-4 rounded-xl bg-[var(--color-bg-app)] border border-[var(--color-border-default)] shadow-sm">
                        <p className="text-xs font-medium text-[var(--color-text-muted)]">
                          {waterDateFilter ? "Selected Date Intake" : "Latest Day Intake"}
                        </p>
                        <p className="text-2xl font-bold text-[var(--color-text-strong)] mt-1">
                          {latestDayWater ? `${Math.round(latestDayWater.total_ml)} ml` : "0 ml"}
                        </p>
                        <span className="text-[11px] text-[var(--color-text-subtle)]">
                          {latestDayWater
                            ? `${Math.round((latestDayWater.total_ml / dailyRecommendedWaterMl) * 100)}% of daily target`
                            : "No logged intake"}
                        </span>
                      </div>

                      <div className="p-4 rounded-xl bg-[var(--color-bg-app)] border border-[var(--color-border-default)] shadow-sm">
                        <p className="text-xs font-medium text-[var(--color-text-muted)]">7-Day Average</p>
                        <p className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
                          {averageWaterMl} ml
                        </p>
                        <span className="text-[11px] text-[var(--color-text-subtle)]">
                          ≈ {Math.round(averageWaterMl / 250)} glasses/day
                        </span>
                      </div>

                      <div className="p-4 rounded-xl bg-[var(--color-bg-app)] border border-[var(--color-border-default)] shadow-sm">
                        <p className="text-xs font-medium text-[var(--color-text-muted)]">Hydration Status</p>
                        <div className="mt-1 flex items-center gap-1.5">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${
                            !latestDayWater || latestDayWater.total_ml === 0
                              ? "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300"
                              : latestDayWater.total_ml >= dailyRecommendedWaterMl
                              ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300"
                              : latestDayWater.total_ml >= dailyRecommendedWaterMl * 0.7
                              ? "bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300"
                              : "bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300"
                          }`}>
                            {!latestDayWater || latestDayWater.total_ml === 0
                              ? "No Data"
                              : latestDayWater.total_ml >= dailyRecommendedWaterMl
                              ? "Optimal (100%+)"
                              : latestDayWater.total_ml >= dailyRecommendedWaterMl * 0.7
                              ? "Moderate (70%+)"
                              : "Under Hydrated"}
                          </span>
                        </div>
                        <span className="text-[11px] text-[var(--color-text-subtle)] block mt-1">
                          {dailyWaterSummaries.length} active day(s) recorded
                        </span>
                      </div>
                    </div>

                    {/* Daily Water Log History Cards */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-base font-bold text-[var(--color-text-strong)] flex items-center gap-2">
                          <Clock size={16} className="text-[var(--color-primary)]" />
                          Hydration History by Date
                        </h4>
                        <span className="text-xs text-[var(--color-text-muted)]">
                          {dailyWaterSummaries.length} date entries
                        </span>
                      </div>

                      {loadingWaterLogs ? (
                        <div className="flex flex-col items-center justify-center py-12 rounded-xl bg-[var(--color-bg-app)] border border-dashed border-[var(--color-border-default)]">
                          <Loader2 className="animate-spin text-2xl text-[var(--color-primary)] mb-2" />
                          <p className="text-sm font-medium text-[var(--color-text-muted)]">Loading water intake records...</p>
                        </div>
                      ) : dailyWaterSummaries.length > 0 ? (
                        <div className="space-y-3">
                          {dailyWaterSummaries.map((dayGroup) => {
                            const percent = Math.min(Math.round((dayGroup.total_ml / dailyRecommendedWaterMl) * 100), 200);
                            const glassCount = (dayGroup.total_ml / 250).toFixed(1);
                            const isMet = dayGroup.total_ml >= dailyRecommendedWaterMl;
                            const formattedDate = new Date(dayGroup.date).toLocaleDateString("en-US", {
                              weekday: "short",
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            });

                            return (
                              <div
                                key={dayGroup.date}
                                className="p-4 sm:p-5 rounded-2xl bg-[var(--color-bg-app)] border-2 border-[var(--color-border-default)] shadow-xs transition-all hover:border-[var(--color-border-hover)]"
                              >
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--color-border-default)]/60">
                                  <div className="flex items-center gap-3">
                                    <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
                                      <Droplets size={20} />
                                    </div>
                                    <div>
                                      <h5 className="font-bold text-sm sm:text-base text-[var(--color-text-strong)]">
                                        {formattedDate}
                                      </h5>
                                      <p className="text-xs text-[var(--color-text-muted)]">
                                        {dayGroup.logs.length} logged intake session{dayGroup.logs.length > 1 ? "s" : ""}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-3 sm:text-right">
                                    <div>
                                      <span className="text-xs text-[var(--color-text-muted)] block">Total Intake</span>
                                      <span className="text-base sm:text-lg font-black text-cyan-600 dark:text-cyan-400">
                                        {Math.round(dayGroup.total_ml)} ml
                                      </span>
                                      <span className="text-xs text-[var(--color-text-muted)] ml-1">
                                        ({glassCount} glasses)
                                      </span>
                                    </div>
                                    <span
                                      className={`px-2.5 py-1 rounded-full text-xs font-bold shrink-0 ${
                                        isMet
                                          ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300"
                                          : percent >= 70
                                          ? "bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300"
                                          : "bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300"
                                      }`}
                                    >
                                      {percent}% Goal
                                    </span>
                                  </div>
                                </div>

                                {/* Progress Bar */}
                                <div className="w-full bg-[var(--color-bg-surface)] rounded-full h-2 mt-3 overflow-hidden border border-[var(--color-border-default)]">
                                  <div
                                    className={`h-full rounded-full transition-all duration-500 ${
                                      isMet ? "bg-emerald-500" : percent >= 70 ? "bg-amber-500" : "bg-cyan-500"
                                    }`}
                                    style={{ width: `${Math.min(percent, 100)}%` }}
                                  />
                                </div>

                                {/* Individual Logged Sessions */}
                                {dayGroup.logs && dayGroup.logs.length > 0 && (
                                  <div className="mt-3 pt-3 border-t border-dashed border-[var(--color-border-default)]/60">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] block mb-2">
                                      Logged Entries:
                                    </span>
                                    <div className="flex flex-wrap gap-2">
                                      {dayGroup.logs.map((entry, idx) => (
                                        <div
                                          key={entry.id || idx}
                                          className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[var(--color-bg-surface)] border border-[var(--color-border-default)] text-xs text-[var(--color-text-strong)]"
                                        >
                                          <Droplets size={12} className="text-cyan-500" />
                                          <span className="font-semibold text-cyan-600 dark:text-cyan-400">{entry.amount_ml} ml</span>
                                          {entry.created_at && (
                                            <span className="text-[10px] text-[var(--color-text-muted)]">
                                              @ {new Date(entry.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="p-8 text-center rounded-2xl bg-[var(--color-bg-app)] border-2 border-dashed border-[var(--color-border-default)] text-[var(--color-text-muted)]">
                          <Droplets size={32} className="mx-auto mb-2 opacity-40 text-cyan-500" />
                          <p className="font-medium">No water intake logs recorded{waterDateFilter ? ` for ${waterDateFilter}` : ""}.</p>
                          {waterDateFilter && (
                            <button
                              type="button"
                              onClick={() => setWaterDateFilter("")}
                              className="mt-3 text-xs text-[var(--color-primary)] underline cursor-pointer"
                            >
                              Show all dates
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* ── WEIGHT LOGS TAB ── */}
                {activeTab === "weight" && (
                  <div className="space-y-6">
                    {/* Header & Date Filter Bar */}
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 p-5 rounded-2xl bg-[var(--color-bg-app)] border-2 border-[var(--color-border-default)] shadow-sm">
                      <div>
                        <h3 className="text-xl font-bold text-[var(--color-text-strong)] flex items-center gap-2">
                          <Scale className="text-[var(--color-primary)]" size={22} />
                          Patient Weight Logs & Progression
                        </h3>
                        <p className="text-xs sm:text-sm text-[var(--color-text-muted)] mt-1">
                          Review weight history, track BMI changes, and inspect logs by date.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-2 bg-[var(--color-bg-surface)] px-3 py-1.5 rounded-xl border border-[var(--color-border-default)]">
                          <Calendar size={15} className="text-[var(--color-text-muted)]" />
                          <input
                            type="date"
                            value={weightDateFilter}
                            onChange={(e) => setWeightDateFilter(e.target.value)}
                            className="bg-transparent text-xs sm:text-sm text-[var(--color-text-strong)] focus:outline-none"
                            title="Filter weight logs by specific date"
                          />
                        </div>
                        {weightDateFilter && (
                          <button
                            type="button"
                            onClick={() => setWeightDateFilter("")}
                            className="text-xs px-2.5 py-1.5 rounded-lg bg-[var(--color-bg-interactive-subtle)] hover:bg-[var(--color-bg-interactive)] text-[var(--color-text-muted)] hover:text-[var(--color-text-strong)] transition-colors flex items-center gap-1"
                          >
                            <X size={13} /> Clear Date
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => fetchWeightLogsForPatient()}
                          className="p-2 rounded-xl bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-interactive)] border border-[var(--color-border-default)] text-[var(--color-text-muted)] hover:text-[var(--color-primary)] transition-colors"
                          title="Refresh weight logs"
                        >
                          <RefreshCw size={15} className={loadingWeightLogs ? "animate-spin" : ""} />
                        </button>
                      </div>
                    </div>

                    {/* Metric Overview Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div className="p-4 rounded-xl bg-[var(--color-bg-app)] border border-[var(--color-border-default)] shadow-sm">
                        <p className="text-xs font-medium text-[var(--color-text-muted)]">Current Weight</p>
                        <p className="text-2xl font-bold text-[var(--color-primary)] mt-1">
                          {currentWeight != null ? `${currentWeight.toFixed(1)} kg` : "Not Set"}
                        </p>
                        <span className="text-[11px] text-[var(--color-text-subtle)]">
                          {patientWeightLogs.length > 0
                            ? `Logged on ${new Date(patientWeightLogs[0].date).toLocaleDateString("en-GB", { day: 'numeric', month: 'short' })}`
                            : "Profile synchronized"}
                        </span>
                      </div>

                      <div className="p-4 rounded-xl bg-[var(--color-bg-app)] border border-[var(--color-border-default)] shadow-sm">
                        <p className="text-xs font-medium text-[var(--color-text-muted)]">Starting Weight</p>
                        <p className="text-2xl font-bold text-[var(--color-text-strong)] mt-1">
                          {startingWeight != null ? `${startingWeight.toFixed(1)} kg` : "—"}
                        </p>
                        <span className="text-[11px] text-[var(--color-text-subtle)]">Initial recorded entry</span>
                      </div>

                      <div className="p-4 rounded-xl bg-[var(--color-bg-app)] border border-[var(--color-border-default)] shadow-sm">
                        <p className="text-xs font-medium text-[var(--color-text-muted)]">Net Weight Change</p>
                        <div className="flex items-center gap-1.5 mt-1">
                          <p className={`text-2xl font-bold ${netChange > 0 ? "text-rose-500" : netChange < 0 ? "text-emerald-500" : "text-[var(--color-text-strong)]"}`}>
                            {netChange != null ? `${netChange > 0 ? "+" : ""}${netChange.toFixed(1)} kg` : "0.0 kg"}
                          </p>
                          {netChange !== 0 && (
                            netChange > 0 ? <TrendingUp size={18} className="text-rose-500" /> : <TrendingDown size={18} className="text-emerald-500" />
                          )}
                        </div>
                        <span className="text-[11px] text-[var(--color-text-subtle)]">Over entire timeline</span>
                      </div>

                      <div className="p-4 rounded-xl bg-[var(--color-bg-app)] border border-[var(--color-border-default)] shadow-sm">
                        <p className="text-xs font-medium text-[var(--color-text-muted)]">Estimated BMI</p>
                        <p className="text-2xl font-bold text-amber-500 mt-1">
                          {calculatedBmi || "—"}
                        </p>
                        <span className="text-[11px] text-[var(--color-text-subtle)]">
                          {profile?.height_cm ? `Height: ${profile.height_cm} cm` : "Height not set"}
                        </span>
                      </div>
                    </div>

                    {/* Progression Chart */}
                    {chartWeightData.length > 1 && (
                      <div className="p-5 rounded-2xl bg-[var(--color-bg-app)] border-2 border-[var(--color-border-default)]">
                        <h4 className="text-sm font-bold text-[var(--color-text-strong)] mb-4">Patient Weight Timeline</h4>
                        <div className="h-64">
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={chartWeightData} margin={{ top: 5, right: 15, left: -20, bottom: 0 }}>
                              <defs>
                                <linearGradient id="patientWeightGrad" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.35} />
                                  <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0.02} />
                                </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-default)" vertical={false} />
                              <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }} axisLine={false} tickLine={false} />
                              <YAxis tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }} axisLine={false} tickLine={false} domain={['dataMin - 1', 'dataMax + 1']} />
                              <Tooltip
                                content={({ active, payload, label }) => {
                                  if (active && payload && payload.length) {
                                    return (
                                      <div className="bg-[var(--color-bg-surface)] p-3 border-2 border-[var(--color-primary)] rounded-lg shadow-lg">
                                        <p className="text-xs font-semibold text-[var(--color-text-muted)]">{label}</p>
                                        <p className="text-sm font-bold text-[var(--color-primary)] mt-0.5">{payload[0].value.toFixed(1)} kg</p>
                                      </div>
                                    );
                                  }
                                  return null;
                                }}
                              />
                              <Area type="monotone" dataKey="weight" stroke="var(--color-primary)" strokeWidth={2.5} fill="url(#patientWeightGrad)" activeDot={{ r: 5, fill: 'var(--color-primary)' }} />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    )}

                    {/* Filtered Logs List */}
                    <div className="rounded-2xl bg-[var(--color-bg-app)] border-2 border-[var(--color-border-default)] overflow-hidden">
                      <div className="p-4 border-b border-[var(--color-border-default)] flex items-center justify-between">
                        <h4 className="text-base font-bold text-[var(--color-text-strong)]">
                          {weightDateFilter ? `Weight Logs for ${new Date(weightDateFilter).toLocaleDateString("en-GB", { day: 'numeric', month: 'short', year: 'numeric' })}` : "Recorded Weight Logs"}
                        </h4>
                        <span className="text-xs text-[var(--color-text-muted)]">
                          {filteredWeightLogs.length} {filteredWeightLogs.length === 1 ? 'entry' : 'entries'}
                        </span>
                      </div>

                      {filteredWeightLogs.length > 0 ? (
                        <div className="divide-y divide-[var(--color-border-default)]">
                          {filteredWeightLogs.map((log, idx) => {
                            const nextLog = filteredWeightLogs[idx + 1];
                            const diff = nextLog ? parseFloat(log.weight_kg) - parseFloat(nextLog.weight_kg) : 0;
                            return (
                              <div key={log.id || idx} className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-[var(--color-bg-surface)] transition-colors">
                                <div className="flex items-center gap-3">
                                  <div className="p-2.5 rounded-xl bg-[var(--color-primary-subtle)] text-[var(--color-primary)]">
                                    <Scale size={18} />
                                  </div>
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <span className="text-lg font-bold text-[var(--color-text-strong)]">
                                        {parseFloat(log.weight_kg).toFixed(1)} kg
                                      </span>
                                      {idx === 0 && !weightDateFilter && (
                                        <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-[var(--color-primary-subtle)] text-[var(--color-primary)]">
                                          Latest
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                                      {new Date(log.date).toLocaleDateString("en-GB", { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                                      {log.time_logged && ` • ${new Date(log.time_logged).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-3">
                                  {nextLog && (
                                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                                      diff > 0 ? "bg-rose-500/10 text-rose-500" : diff < 0 ? "bg-emerald-500/10 text-emerald-500" : "bg-[var(--color-bg-interactive-subtle)] text-[var(--color-text-muted)]"
                                    }`}>
                                      {diff > 0 ? <TrendingUp size={12} /> : diff < 0 ? <TrendingDown size={12} /> : null}
                                      {diff > 0 ? `+${diff.toFixed(1)} kg` : diff < 0 ? `${diff.toFixed(1)} kg` : "0.0 kg"}
                                    </span>
                                  )}
                                  {profile?.height_cm && (
                                    <span className="text-xs px-2.5 py-1 rounded-lg bg-[var(--color-bg-surface)] border border-[var(--color-border-default)] text-[var(--color-text-muted)]">
                                      BMI: {(log.weight_kg / ((profile.height_cm / 100) ** 2)).toFixed(1)}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="p-12 text-center text-[var(--color-text-muted)]">
                          <Scale size={32} className="mx-auto mb-2 opacity-40" />
                          <p className="font-medium">No weight logs recorded{weightDateFilter ? ` for ${weightDateFilter}` : ""}.</p>
                          {weightDateFilter && (
                            <button
                              type="button"
                              onClick={() => setWeightDateFilter("")}
                              className="mt-3 text-xs text-[var(--color-primary)] underline"
                            >
                              Show all dates
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Diet plan tab is unchanged logically but will benefit from the overall aesthetic updates */}
                {activeTab === "diet" && (
                  <div className="space-y-6">
                    <div className="bg-[var(--color-bg-app)] border-2 border-[var(--color-border-default)] p-4 rounded-xl flex flex-wrap gap-6 justify-between items-center">
                      <h2 className="text-xl font-[var(--font-secondary)] font-semibold text-[var(--color-text-strong)]">
                        Diet Plan Management
                      </h2>
                      <div className="flex flex-col sm:flex-row sm:items-end gap-3 sm:gap-4 w-full sm:w-auto">
                        {planOptions.length > 0 && (
                          <div className="w-full sm:w-auto">
                            <label
                              htmlFor="plan-selector"
                              className="block text-sm font-medium text-[var(--color-text-default)] mb-1"
                            >
                              View Plan:
                            </label>
                            <div className="relative">
                              <select
                                id="plan-selector"
                                value={selectedPlanId || ""}
                                onChange={handlePlanChange}
                                className="appearance-none w-full sm:w-80 min-w-0 bg-[var(--color-bg-surface)] border-2 border-[var(--color-border-default)] text-sm text-[var(--color-text-strong)] font-semibold py-2 pl-3 pr-8 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]"
                              >
                                {planOptions.map((plan) => (
                                  <option key={plan.id} value={plan.id}>
                                    {plan.label}
                                  </option>
                                ))}
                              </select>
                              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-[var(--color-text-default)]">
                                <FaChevronDown size={12} />
                              </div>
                            </div>
                          </div>
                        )}
                        <div
                          className="w-full sm:w-auto"
                          title={
                            dietAccess && !dietAccess.allowed
                              ? dietAccess.reason || "Patient does not have an active subscription for AI diet generation."
                              : hasPendingPlan
                                ? "Cannot generate while a plan is pending review or generating."
                                : "Generate a new AI diet plan"
                          }
                        >
                          <button
                            onClick={handleOpenGenerateModal}
                            disabled={(dietAccess && !dietAccess.allowed) || hasPendingPlan || isGenerating}
                            className={`flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg font-semibold text-sm transition-all w-full sm:w-44 ${(dietAccess && !dietAccess.allowed) || hasPendingPlan || isGenerating
                                ? "bg-[var(--color-bg-interactive-subtle)] opacity-60 cursor-not-allowed text-[var(--color-text-muted)]"
                                : "bg-[var(--color-primary)] text-[var(--color-text-on-primary)] hover:bg-[var(--color-primary-hover)] hover:shadow-lg hover:-translate-y-0.5 cursor-pointer"
                              }`}
                          >
                            {isGenerating ? (
                              <FaSpinner className="animate-spin" />
                            ) : (
                              <FaPlus />
                            )}{" "}
                            {isGenerating
                              ? "Generating..."
                              : "Generate New Plan"}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* --- Subscription Blocker Reason OR Profile/Lab Recommendation Banner --- */}
                    {dietAccess && !dietAccess.allowed ? (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        className="relative flex items-center gap-5 p-5 overflow-hidden rounded-xl border-2 border-amber-300 dark:border-amber-700 bg-amber-50/90 dark:bg-amber-950/40 shadow-sm"
                      >
                        <div className="relative z-10 flex-shrink-0 p-3 bg-white dark:bg-slate-900 rounded-full shadow-sm">
                          <AlertTriangle className="h-7 w-7 text-amber-600" />
                        </div>
                        <div className="relative z-10 flex-grow">
                          <h3 className="text-base sm:text-lg font-extrabold text-amber-950 dark:text-amber-100">
                            AI Diet Generation Blocked — Subscription Required
                          </h3>
                          <p className="mt-1 text-sm font-semibold text-amber-900 dark:text-amber-200">
                            Reason: {dietAccess.reason || "Patient does not have an active subscription plan with AI Diet access."}
                          </p>
                          <p className="mt-1 text-xs text-amber-800 dark:text-amber-300">
                            Ask the patient to activate or upgrade their subscription plan from their Plans page to unlock AI diet generation.
                          </p>
                        </div>
                      </motion.div>
                    ) : (
                      <>
                        {/* Helpful suggestion (unlocked) when profile is incomplete or lab reports are missing */}
                        {(!isProfileComplete || !hasLabReports) && (
                          <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="flex items-center justify-between gap-3 p-3.5 rounded-xl border-2 border-indigo-200 dark:border-indigo-800 bg-indigo-50/90 dark:bg-indigo-950/40 text-indigo-950 dark:text-indigo-200 text-xs flex-wrap font-medium"
                          >
                            <div className="flex items-center gap-3">
                              <Zap size={16} className="text-indigo-600 dark:text-indigo-400 flex-shrink-0" />
                              <div>
                                <span className="font-black text-indigo-950 dark:text-indigo-100">Accuracy Tip:</span>{" "}
                                {!isProfileComplete && !hasLabReports
                                  ? "Patient's Health Profile is incomplete and no Lab Reports are uploaded yet. You can still generate a diet plan, or update both for higher clinical accuracy."
                                  : !isProfileComplete
                                    ? "Patient's Health Profile has missing fields. Updating the Health Profile improves AI diet plan accuracy."
                                    : "AI clinical suggestions and diet plans are tailored using the patient's baseline profile. Adding blood lab reports unlocks deeper biomarker precision."}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 flex-wrap">
                              {!isProfileComplete && (
                                <button
                                  type="button"
                                  onClick={() => setActiveTab("profile")}
                                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-indigo-100 text-indigo-700 border border-indigo-300 font-bold transition-all text-xs cursor-pointer shadow-xs"
                                >
                                  <span>Update Profile</span>
                                </button>
                              )}
                              {!hasLabReports && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveTab("reports");
                                    handleOpenAddReportModal();
                                  }}
                                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition-all text-xs cursor-pointer shadow-xs"
                                >
                                  <Plus size={14} />
                                  <span>Upload Lab Report</span>
                                </button>
                              )}
                            </div>
                          </motion.div>
                        )}

                        {/* 4 Quick AI Clinical Suggestions Section - Always rendered together with the diet plan */}
                        {aiSuggestions.length > 0 && (
                          <motion.div
                            initial={{ opacity: 0, y: 15 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1, duration: 0.4 }}
                            className="bg-[var(--color-bg-app)] border-2 border-[var(--color-border-default)] p-4 sm:p-6 rounded-2xl space-y-4 shadow-sm"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-[var(--color-border-default)]">
                              <div>
                                <h3 className="text-base sm:text-lg font-[var(--font-primary)] font-extrabold text-[var(--color-text-strong)] flex items-center gap-2">
                                  <span>Clinical Suggestions & Strategy for {profile.full_name}</span>
                                  <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20">
                                    4 Quick Suggestions
                                  </span>
                                </h3>
                                <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                                  4 core clinical pillars synthesized alongside the diet plan from patient vitals and biomarkers.
                                </p>
                              </div>

                              <div className="flex items-center gap-2 flex-wrap">
                                <button
                                  type="button"
                                  onClick={handleResetSuggestions}
                                  title="Reset clinical suggestions to original AI synthesized defaults"
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-text-strong)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-interactive-subtle)] border border-[var(--color-border-default)] hover:border-[var(--color-border-hover)] transition-all cursor-pointer shadow-2xs"
                                >
                                  <RotateCcw size={12} /> Reset to Defaults
                                </button>
                                <button
                                  type="button"
                                  onClick={handleOpenAddSuggestion}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold text-[var(--color-primary)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-primary-bg-subtle)] border border-[var(--color-border-hover)] transition-all cursor-pointer shadow-2xs"
                                >
                                  <Plus size={13} /> Add Custom
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                              {aiSuggestions.map((card, idx) => (
                                <motion.div
                                  key={card.id || card.key || idx}
                                  whileHover={{ y: -3, transition: { duration: 0.2 } }}
                                  className="group relative p-4 rounded-2xl border-2 border-[var(--color-border-default)] hover:border-[var(--color-primary)]/60 bg-[var(--color-bg-surface)] transition-all duration-200 flex flex-col justify-between shadow-2xs hover:shadow-md"
                                >
                                  <div>
                                    {/* Card Top Row */}
                                    <div className="flex items-center justify-between gap-2 mb-2.5">
                                      <div className="flex items-center gap-2">
                                        {renderSuggestionIcon(card)}
                                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--color-text-muted)] bg-[var(--color-bg-app)] px-2 py-0.5 rounded-md border border-[var(--color-border-default)] line-clamp-1">
                                          {card.category || "Clinical Strategy"}
                                        </span>
                                      </div>

                                      {/* Action buttons */}
                                      <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                                        <button
                                          type="button"
                                          onClick={() => handleCopySuggestionText(card)}
                                          title="Copy recommendation"
                                          className="p-1 rounded-lg text-[var(--color-text-muted)] hover:text-[var(--color-primary)] hover:bg-[var(--color-bg-interactive-subtle)] transition-colors cursor-pointer"
                                        >
                                          {copiedSuggestionKey === (card.id || card.key) ? (
                                            <Check size={13} className="text-emerald-500" />
                                          ) : (
                                            <Copy size={13} />
                                          )}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleOpenEditSuggestion(card, idx)}
                                          title="Edit suggestion"
                                          className="p-1 rounded-lg text-[var(--color-text-muted)] hover:text-[var(--color-primary)] hover:bg-[var(--color-bg-interactive-subtle)] transition-colors cursor-pointer"
                                        >
                                          <Pencil size={13} />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteSuggestion(idx)}
                                          title="Remove suggestion"
                                          className="p-1 rounded-lg text-[var(--color-text-muted)] hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950 transition-colors cursor-pointer"
                                        >
                                          <Trash2 size={13} />
                                        </button>
                                      </div>
                                    </div>

                                    {/* Title & Description */}
                                    <h4 className="text-sm font-black font-[var(--font-primary)] text-[var(--color-text-strong)] group-hover:text-[var(--color-primary)] transition-colors mb-1.5">
                                      {card.title}
                                    </h4>
                                    <p className="text-xs text-[var(--color-text-default)] leading-relaxed font-[var(--font-secondary)]">
                                      {card.description}
                                    </p>
                                  </div>

                                  <div className="pt-3 mt-3 border-t border-dashed border-[var(--color-border-default)] flex items-center justify-between text-[11px] text-[var(--color-text-muted)]">
                                    <span className="font-semibold">Quick suggestion</span>
                                    <button
                                      type="button"
                                      onClick={() => handleOpenEditSuggestion(card, idx)}
                                      className="text-[var(--color-primary)] font-bold hover:underline cursor-pointer"
                                    >
                                      Modify →
                                    </button>
                                  </div>
                                </motion.div>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </>
                    )}

                    {/* Interactive Modal for Adding / Editing Suggestion */}
                    <AnimatePresence>
                      {suggestionModal.isOpen && (
                        <div
                          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs font-[var(--font-secondary)]"
                          onClick={() => setSuggestionModal({ isOpen: false, isNew: false, index: null, form: { title: "", category: "", description: "" } })}
                        >
                          <motion.div
                            initial={{ opacity: 0, scale: 0.94, y: 15 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.94, y: 15 }}
                            onClick={(e) => e.stopPropagation()}
                            className="w-full max-w-lg bg-[var(--color-bg-surface)] border-2 border-[var(--color-border-default)] rounded-3xl shadow-2xl p-6 space-y-4"
                          >
                            <div className="flex items-center justify-between pb-3 border-b border-[var(--color-border-default)]">
                              <h3 className="text-base font-extrabold font-[var(--font-primary)] text-[var(--color-text-strong)]">
                                {suggestionModal.isNew ? "Add Custom Clinical Suggestion" : "Edit Clinical Suggestion"}
                              </h3>
                              <button
                                type="button"
                                onClick={() => setSuggestionModal({ isOpen: false, isNew: false, index: null, form: { title: "", category: "", description: "" } })}
                                className="p-1.5 rounded-xl text-[var(--color-text-muted)] hover:text-[var(--color-text-strong)] hover:bg-[var(--color-bg-interactive-subtle)] transition-colors cursor-pointer"
                              >
                                <X size={16} />
                              </button>
                            </div>

                            <form onSubmit={handleSaveSuggestionModal} className="space-y-3.5">
                              <div>
                                <label className="block text-xs font-bold text-[var(--color-text-strong)] mb-1">
                                  Recommendation Title
                                </label>
                                <input
                                  type="text"
                                  value={suggestionModal.form.title}
                                  onChange={(e) =>
                                    setSuggestionModal((prev) => ({
                                      ...prev,
                                      form: { ...prev.form, title: e.target.value },
                                    }))
                                  }
                                  placeholder="e.g., Low Glycemic & High Soluble Fiber Diet"
                                  className="w-full p-2.5 bg-[var(--color-bg-app)] border-2 border-[var(--color-border-default)] rounded-xl text-xs text-[var(--color-text-strong)] focus:border-[var(--color-primary)] outline-none"
                                />
                              </div>

                              <div>
                                <label className="block text-xs font-bold text-[var(--color-text-strong)] mb-1">
                                  Category / Clinical Pillar
                                </label>
                                <div className="flex flex-wrap gap-1.5 mb-2">
                                  {[
                                    "Foods to Avoid",
                                    "Foods to Follow",
                                    "Exercise & Activity",
                                    "Lifestyle & Hydration",
                                  ].map((cat) => (
                                    <button
                                      key={cat}
                                      type="button"
                                      onClick={() =>
                                        setSuggestionModal((prev) => ({
                                          ...prev,
                                          form: { ...prev.form, category: cat },
                                        }))
                                      }
                                      className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg border transition-all cursor-pointer ${
                                        suggestionModal.form.category === cat
                                          ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)]"
                                          : "bg-[var(--color-bg-app)] text-[var(--color-text-muted)] border-[var(--color-border-default)] hover:border-[var(--color-primary)]/50"
                                      }`}
                                    >
                                      {cat}
                                    </button>
                                  ))}
                                </div>
                                <input
                                  type="text"
                                  value={suggestionModal.form.category}
                                  onChange={(e) =>
                                    setSuggestionModal((prev) => ({
                                      ...prev,
                                      form: { ...prev.form, category: e.target.value },
                                    }))
                                  }
                                  placeholder="e.g., Foods to Avoid / Foods to Follow / Exercise & Activity"
                                  className="w-full p-2.5 bg-[var(--color-bg-app)] border-2 border-[var(--color-border-default)] rounded-xl text-xs text-[var(--color-text-strong)] focus:border-[var(--color-primary)] outline-none"
                                />
                              </div>

                              <div>
                                <label className="block text-xs font-bold text-[var(--color-text-strong)] mb-1">
                                  Clinical Guidance & Description
                                </label>
                                <textarea
                                  rows={4}
                                  value={suggestionModal.form.description}
                                  onChange={(e) =>
                                    setSuggestionModal((prev) => ({
                                      ...prev,
                                      form: { ...prev.form, description: e.target.value },
                                    }))
                                  }
                                  placeholder="Provide specific dietary advice, macro targets, and clinical instructions for this patient..."
                                  className="w-full p-2.5 bg-[var(--color-bg-app)] border-2 border-[var(--color-border-default)] rounded-xl text-xs text-[var(--color-text-strong)] focus:border-[var(--color-primary)] outline-none"
                                />
                              </div>

                              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--color-border-default)]">
                                <button
                                  type="button"
                                  onClick={() => setSuggestionModal({ isOpen: false, isNew: false, index: null, form: { title: "", category: "", description: "", iconType: "Sparkles" } })}
                                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--color-text-muted)] hover:bg-[var(--color-bg-interactive-subtle)] transition-colors cursor-pointer"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="submit"
                                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] transition-all cursor-pointer shadow-xs"
                                >
                                  <Check size={13} /> Save Suggestion
                                </button>
                              </div>
                            </form>
                          </motion.div>
                        </div>
                      )}
                    </AnimatePresence>

                    {currentPlan?.status === "generating" && (
                      <div className="p-10 text-center bg-[var(--color-bg-app)] rounded-xl border-2 border-dashed border-[var(--color-border-default)]">
                        <FaSpinner className="animate-spin text-4xl text-[var(--color-primary)] mx-auto mb-4" />
                        <p className="font-semibold text-lg text-[var(--color-text-strong)]">
                          AI is generating the diet plan...
                        </p>
                      </div>
                    )}
                    {currentPlan?.status === "failed" && (
                      <div className="p-8 text-center bg-red-50 border border-red-200 rounded-xl">
                        <AlertTriangle className="mx-auto text-red-500 text-3xl mb-3" />
                        <p className="font-semibold text-red-600 mb-4">
                          AI failed to generate the plan.
                        </p>
                        <button
                          onClick={handleOpenGenerateModal}
                          className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 cursor-pointer"
                        >
                          Retry
                        </button>
                      </div>
                    )}


                    {isPlanRenderable ? (

                      diets.map((diet) => {
                        // --- THIS IS THE FIX ---
                        // We now explicitly filter the keys to only include ones that start with "Day"
                        const planDays = Object.keys(diet.meals || {}).filter(key =>
                          key.toLowerCase().startsWith('day ')
                        );
                        const activeDay =
                          activeDayPerDiet[diet.id] ||
                          (planDays.length > 0 ? planDays[0] : null);
                        const isEditingThisDay =
                          editingDay?.dietId === diet.id &&
                          editingDay?.day === activeDay;

                        const durationDays = planDays.length > 0 ? planDays.length : 3;
                        const startDate = diet.for_week_starting
                          ? new Date(diet.for_week_starting + "T00:00:00")
                          : null;
                        const endDate = startDate
                          ? new Date(startDate.getTime() + (durationDays - 1) * 24 * 60 * 60 * 1000)
                          : null;
                        const dateRangeStr =
                          startDate && !isNaN(startDate.getTime()) && endDate && !isNaN(endDate.getTime())
                            ? `${startDate.toLocaleDateString(undefined, {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })} – ${endDate.toLocaleDateString(undefined, {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })}`
                            : diet.for_week_starting || "Active Plan";
                        const createdDateStr = diet.created_at
                          ? new Date(diet.created_at).toLocaleDateString(
                              undefined,
                              {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              }
                            )
                          : null;

                        return (
                          <div
                            key={diet.id}
                            className="bg-[var(--color-bg-surface)] p-6 rounded-xl border-2 border-[var(--color-border-default)] space-y-4 shadow-sm"
                          >
                            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b-2 border-dashed border-[var(--color-border-default)]">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 className="text-lg font-bold font-[var(--font-secondary)] text-[var(--color-text-strong)]">
                                    Effective: {dateRangeStr}
                                  </h3>
                                  <span className="text-xs px-2 py-0.5 font-semibold rounded bg-[var(--color-bg-interactive-subtle)] text-[var(--color-text-muted)]">
                                    {durationDays}-Day Plan
                                  </span>
                                  {startDate && startDate > new Date(getLocalDateStr(0) + "T23:59:59") && (
                                    <span className="text-xs px-2.5 py-0.5 font-bold rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                                      Upcoming · Starts {startDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                    </span>
                                  )}
                                </div>
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--color-text-muted)]">
                                  <span>
                                    Generated by:{" "}
                                    <strong className="capitalize text-[var(--color-text-default)]">
                                      {diet.generated_by || "AI System"}
                                    </strong>
                                  </span>
                                  {createdDateStr && (
                                    <span>
                                      Created:{" "}
                                      <strong className="text-[var(--color-text-default)]">
                                        {createdDateStr}
                                      </strong>
                                    </span>
                                  )}
                                  {diet.nutritionist_comment && diet.status === "rejected" && (
                                    <span className="text-[var(--color-danger-text)] italic">
                                      Reason: "{diet.nutritionist_comment}"
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-3 self-end md:self-center">
                                <span
                                  className={`px-3 py-1 text-xs font-bold rounded-full capitalize ${
                                    diet.is_deleted || diet.status === "disabled" || diet.status === "archived"
                                      ? "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                                      : diet.status === "approved"
                                      ? "bg-[var(--color-success-bg-subtle)] text-[var(--color-success-text)]"
                                      : diet.status === "pending"
                                      ? "bg-[var(--color-warning-bg-subtle)] text-[var(--color-warning-text)]"
                                      : "bg-[var(--color-danger-bg-subtle)] text-[var(--color-danger-text)]"
                                  }`}
                                >
                                  {diet.is_deleted || diet.status === "disabled" || diet.status === "archived"
                                    ? "Disabled"
                                    : diet.status === "approved"
                                    ? "Approved & Active"
                                    : diet.status === "pending"
                                    ? "Pending Review"
                                    : diet.status}
                                </span>

                                {!diet.is_deleted && diet.status !== "disabled" && diet.status !== "archived" && (diet.status === "approved" || diet.status === "active") && (
                                  <button
                                    onClick={() => handleDisablePlan(diet.id)}
                                    disabled={isDisablingPlan === diet.id}
                                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[var(--color-danger-text)] bg-[var(--color-danger-bg-subtle)] border border-[var(--color-danger-border)] hover:bg-[var(--color-danger-bg)] hover:text-white rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm cursor-pointer"
                                    title="Disable Plan"
                                    aria-label={`Disable plan ${diet.id}`}
                                  >
                                    {isDisablingPlan === diet.id ? (
                                      <FaSpinner className="animate-spin" />
                                    ) : (
                                      <Ban className="w-3.5 h-3.5" />
                                    )}
                                    <span>Disable</span>
                                  </button>
                                )}

                                {(diet.is_deleted || diet.status === "disabled" || diet.status === "archived") && (
                                  <button
                                    onClick={() => handleEnablePlan(diet.id)}
                                    disabled={isEnablingPlan === diet.id}
                                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-600 hover:text-white dark:hover:bg-emerald-600 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm cursor-pointer"
                                    title="Enable and Restore Plan"
                                    aria-label={`Enable plan ${diet.id}`}
                                  >
                                    {isEnablingPlan === diet.id ? (
                                      <FaSpinner className="animate-spin" />
                                    ) : (
                                      <RotateCcw className="w-3.5 h-3.5" />
                                    )}
                                    <span>Enable Plan</span>
                                  </button>
                                )}
                              </div>
                            </div>



                            {planDays.length > 0 && (
                              <div className="flex flex-wrap gap-2 border-b-2 border-[var(--color-border-default)] pb-4">
                                {planDays.map((day) => {
                                  const dayNum = parseInt(day.replace(/[^0-9]/g, ""), 10);
                                  const dayDate = startDate && !isNaN(dayNum) && !isNaN(startDate.getTime())
                                    ? new Date(startDate.getTime() + (dayNum - 1) * 24 * 60 * 60 * 1000)
                                    : null;
                                  const formattedDayDate = dayDate
                                    ? dayDate.toLocaleDateString(undefined, { month: "short", day: "numeric" })
                                    : null;

                                  return (
                                    <button
                                      key={day}
                                      onClick={() => {
                                        setActiveDayPerDiet((prev) => ({
                                          ...prev,
                                          [diet.id]: day,
                                        }));
                                        setEditingDay(null);
                                      }}
                                      className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-all capitalize cursor-pointer ${activeDay === day
                                          ? "bg-[var(--color-primary)] text-[var(--color-text-on-primary)] shadow-md"
                                          : "bg-[var(--color-bg-app)] text-[var(--color-text-default)] hover:bg-[var(--color-bg-interactive-subtle)]"
                                        }`}
                                    >
                                      <span>{day.replace(/_/g, " ")}</span>
                                      {formattedDayDate && (
                                        <span
                                          className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                                            activeDay === day
                                              ? "bg-white/20 text-white"
                                              : "bg-[var(--color-bg-surface)] text-[var(--color-text-muted)] border border-[var(--color-border-default)]"
                                          }`}
                                        >
                                          {formattedDayDate}
                                        </span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            {activeDay && diet.meals[activeDay] && (
                              <AnimatePresence mode="wait">
                                <motion.div
                                  key={activeDay}
                                  initial={{ opacity: 0, y: 10 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, y: -10 }}
                                  className="overflow-x-auto"
                                >
                                  <table className="min-w-full text-sm">
                                    <thead className="bg-[var(--color-bg-app)]">
                                      <tr>
                                        <th className="py-2 px-3 text-left font-semibold text-[var(--color-text-muted)]">
                                          Meal Time
                                        </th>
                                        <th className="py-2 px-3 text-left font-semibold text-[var(--color-text-muted)]">
                                          Food Item
                                        </th>
                                        <th className="py-2 px-3 text-left font-semibold text-[var(--color-text-muted)]">
                                          Calories(g)
                                        </th>
                                        <th className="py-2 px-3 text-left font-semibold text-[var(--color-text-muted)]">
                                          Carbs(g)
                                        </th>
                                        <th className="py-2 px-3 text-left font-semibold text-[var(--color-text-muted)]">
                                          Fiber(g)
                                        </th>
                                        <th className="py-2 px-3 text-left font-semibold text-[var(--color-text-muted)]">
                                          Protein(g)
                                        </th>
                                        <th className="py-2 px-3 text-left font-semibold text-[var(--color-text-muted)]">
                                          Sugar(g)
                                        </th>
                                        <th className="py-2 px-3 text-left font-semibold text-[var(--color-text-muted)]">
                                          Fats(g)
                                        </th>
                                        {!isCurrentPlanApproved && (
                                          <th className="py-2 px-3 text-center font-semibold text-[var(--color-text-muted)] w-20">
                                            Actions
                                          </th>
                                        )}
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {(() => {
                                        // Create a quick lookup map with normalized keys from the current diet data.
                                        // This handles any key format from the API ("Early-Morning", "breakfast", etc.).
                                        const mealLookup = Object.entries(diet.meals[activeDay] || {}).reduce((acc, [key, value]) => {
                                          const normalized = key.replace(/-/g, " ").toLowerCase();
                                          // Store the data AND the original key for editing state management
                                          acc[normalized] = { ...value, originalKey: key };
                                          return acc;
                                        }, {});

                                        // Now, map over our *display order* and use the lookup map for a perfect match.
                                        return DIET_PLAN_MEAL_ORDER.map((canonicalMealType) => {
                                          const normalizedKey = canonicalMealType.toLowerCase();
                                          const meal = mealLookup[normalizedKey]; // Direct, unambiguous lookup

                                          // If no meal of this type exists in the data, don't render a row.
                                          if (!meal) {
                                            return null;
                                          }

                                          // A meal was found, so we can get its original key for the input handler.
                                          const originalKeyForState = meal.originalKey;
                                          const inputClass =
                                            "w-full bg-[var(--color-bg-surface)] border border-[var(--color-border-default)] rounded px-2 py-1 text-sm focus:ring-1 focus:ring-[var(--color-primary)] focus:outline-none";
                                          const displayMealName = (meal.quantity && !meal.food_name?.includes("(") && (meal.quantity.includes("(") || /bowl|katori|cup|tbsp|tsp|roti|glass/i.test(meal.quantity)))
                                            ? meal.quantity
                                            : (meal.food_name || meal.quantity || "");

                                          return (
                                            <tr
                                              key={canonicalMealType} // Use the clean, canonical name for the React key
                                              className="border-b border-[var(--color-border-default)] hover:bg-[var(--color-bg-app)]/50"
                                            >
                                              <td className="py-3 px-3 capitalize font-semibold text-[var(--color-text-strong)]">
                                                {canonicalMealType}
                                              </td>
                                              <td className="py-3 px-3">
                                                {isEditingThisDay ? (
                                                  <input
                                                    type="text"
                                                    value={
                                                      editStates[diet.id]?.[activeDay]?.[originalKeyForState]?.food_name ??
                                                      displayMealName ??
                                                      ""
                                                    }
                                                    onChange={(e) =>
                                                      handleInputChange(
                                                        diet.id,
                                                        activeDay,
                                                        originalKeyForState,
                                                        "food_name",
                                                        e.target.value
                                                      )
                                                    }
                                                    // Add the disabled attribute here VVV
                                                    disabled={diet.status === 'approved'}
                                                    className={`${inputClass} ${diet.status === 'approved' ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                                                  />
                                                ) : (
                                                  displayMealName || ""
                                                )}
                                              </td>
                                              <td className="py-3 px-3">{meal.Calories ?? "-"}</td>
                                              <td className="py-3 px-3">{meal.Carbs ?? "-"}</td>
                                              <td className="py-3 px-3">{meal.Fiber ?? "-"}</td>
                                              <td className="py-3 px-3">{meal.Protein ?? "-"}</td>
                                              <td className="py-3 px-3">{meal.Sugar ?? "-"}</td>
                                              <td className="py-3 px-3">{meal.Fats ?? "-"}</td>
                                              {!isCurrentPlanApproved && (
                                                <td className="py-3 px-3 text-center">
                                                  {!isEditingThisDay && diet.status !== "rejected" && (
                                                    <button
                                                      onClick={() =>
                                                        setEditingDay({
                                                          dietId: diet.id,
                                                          day: activeDay,
                                                        })
                                                      }
                                                      className="text-[var(--color-text-default)] hover:text-[var(--color-primary)] transition-colors"
                                                      title={`Edit ${activeDay.charAt(0).toUpperCase() +
                                                        activeDay.slice(1)
                                                        }'s Plan`}
                                                    >
                                                      <FaPencilAlt />
                                                    </button>
                                                  )}
                                                </td>
                                              )}
                                            </tr>
                                          );
                                        });
                                      })()}
                                    </tbody>
                                    {/* --- Table footer for displaying daily totals --- */}
                                    {(() => {
                                      const currentTotals = getDailyTotals(diet, activeDay) || dailyTotals;
                                      if (!currentTotals) return null;
                                      return (
                                        <tfoot className="bg-[var(--color-bg-app)] border-t-2 border-[var(--color-border-default)]">
                                          <tr>
                                            <td
                                              colSpan="2"
                                              className="py-3 px-3 text-right font-bold text-[var(--color-text-strong)]"
                                            >
                                              Daily Totals:
                                            </td>
                                            <td className="py-3 px-3 font-bold text-[var(--color-primary)]">
                                              {currentTotals.Calories.toFixed(1)}
                                            </td>
                                            <td className="py-3 px-3 font-bold text-[var(--color-text-strong)]">
                                              {currentTotals.Carbs.toFixed(1)}
                                            </td>
                                            <td className="py-3 px-3 font-bold text-[var(--color-text-strong)]">
                                              {currentTotals.Fiber.toFixed(1)}
                                            </td>
                                            <td className="py-3 px-3 font-bold text-[var(--color-text-strong)]">
                                              {currentTotals.Protein.toFixed(1)}
                                            </td>
                                            <td className="py-3 px-3 font-bold text-[var(--color-text-strong)]">
                                              {currentTotals.Sugar.toFixed(1)}
                                            </td>
                                            <td className="py-3 px-3 font-bold text-[var(--color-text-strong)]">
                                              {currentTotals.Fats.toFixed(1)}
                                            </td>
                                            <td className="py-3 px-3"></td>
                                          </tr>
                                        </tfoot>
                                      );
                                    })()}
                                  </table>
                                </motion.div>
                              </AnimatePresence>
                            )}

                            <div className="pt-4 space-y-4">
                              {isEditingThisDay && (
                                <div className="flex items-center gap-4 p-4 bg-[var(--color-bg-app)] rounded-lg">
                                  <p className="text-sm font-semibold text-[var(--color-text-strong)] flex-grow">
                                    {/* Add a message if the plan is approved */}
                                    {diet.status === 'approved' ? (
                                      <span className="text-[var(--color-success-text)]">
                                        This plan is approved and cannot be edited.
                                      </span>
                                    ) : (
                                      <>
                                        Editing plan for{" "}
                                        <span className="capitalize">
                                          {activeDay?.replace(/_/g, " ")}
                                        </span>.
                                      </>
                                    )}
                                  </p>
                                  <button
                                    onClick={() =>
                                      handleCancelEdit(diet.id, activeDay)
                                    }
                                    className="flex items-center gap-2 px-4 py-2 rounded-lg font-semibold text-sm bg-[var(--color-bg-interactive-subtle)] text-[var(--color-text-default)] hover:bg-opacity-80"
                                  >
                                    <FaTimes />
                                    {/* Change text based on context */}
                                    {diet.status === 'approved' ? 'Close' : 'Cancel'}
                                  </button>

                                  {/* Conditionally render the Save button VVV */}
                                  {diet.status !== 'approved' && (
                                    <button
                                      onClick={() =>
                                        handleSave(diet.id, activeDay)
                                      }
                                      disabled={isSaving}
                                      className="flex items-center justify-center gap-2 px-4 py-2 w-28 rounded-lg font-semibold text-sm bg-[var(--color-success-bg)] text-[var(--color-success-text)] hover:bg-[var(--color-success-bg-hover)] disabled:opacity-50"
                                    >
                                      {isSaving ? (
                                        <FaSpinner className="animate-spin" />
                                      ) : (
                                        <FaSave />
                                      )}{" "}
                                      Save
                                    </button>
                                  )}
                                </div>
                              )}
                              {!diet.is_deleted && diet.status !== "disabled" && diet.status !== "archived" && diet.status === "pending" && (
                                <div className="p-4 bg-[var(--color-info-bg-subtle)] border-2 border-[var(--color-info-text)]/20 rounded-lg space-y-3">
                                  <h4 className="font-semibold text-[var(--color-info-text)]">
                                    Review This Plan
                                  </h4>
                                  <textarea
                                    value={comment}
                                    onChange={(e) => setComment(e.target.value)}
                                    placeholder="Add instructions or comments... (required for rejection)"
                                    className="w-full p-2 text-sm bg-[var(--color-bg-surface)] border-2 border-[var(--color-border-default)] rounded-md focus:border-[var(--color-primary)] outline-none"
                                    rows="3"
                                  ></textarea>
                                  <div className="flex items-center gap-4">
                                    <button
                                      onClick={() =>
                                        handleReview(diet.id, "approved")
                                      }
                                      disabled={isReviewing}
                                      className="flex items-center justify-center gap-2 px-4 py-2 w-32 rounded-lg font-semibold text-sm bg-[var(--color-success-bg)] text-[var(--color-success-text)] hover:bg-[var(--color-success-bg-hover)] disabled:opacity-50"
                                    >
                                      {isReviewing ? (
                                        <FaSpinner className="animate-spin" />
                                      ) : (
                                        <FaCheck />
                                      )}{" "}
                                      Approve
                                    </button>
                                    <button
                                      onClick={() =>
                                        handleReview(diet.id, "rejected")
                                      }
                                      disabled={isReviewing || !comment}
                                      className="flex items-center justify-center gap-2 px-4 py-2 w-32 rounded-lg font-semibold text-sm bg-[var(--color-danger-bg)] text-[var(--color-danger-text)] hover:bg-[var(--color-danger-bg-hover)] disabled:opacity-50"
                                    >
                                      {isReviewing ? (
                                        <FaSpinner className="animate-spin" />
                                      ) : (
                                        <FaTimes />
                                      )}{" "}
                                      Reject
                                    </button>
                                  </div>
                                </div>
                              )}
                              {!diet.is_deleted && diet.status !== "disabled" && diet.status !== "archived" && diet.status === "approved" && (
                                <div className="p-5 bg-[var(--color-bg-app)] border-2 border-dashed border-[var(--color-border-default)] rounded-xl space-y-4 mt-4">
                                  <div>
                                    <h4 className="text-lg font-semibold text-[var(--color-text-strong)]">
                                      Help Improve Our AI
                                    </h4>
                                    <p className="text-sm text-[var(--color-text-secondary)]">
                                      Was this AI-generated plan helpful for the
                                      patient?
                                    </p>
                                  </div>

                                  <textarea
                                    value={feedback}
                                    onChange={(e) =>
                                      setFeedback(e.target.value)
                                    }
                                    placeholder="Optional: Provide specific feedback to help the AI learn..."
                                    className="w-full p-2.5 text-sm bg-[var(--color-bg-surface)] border border-[var(--color-border-default)] rounded-md focus:ring-2 focus:ring-[var(--color-primary)]/50 focus:border-[var(--color-primary)] outline-none transition-all duration-200"
                                    rows="3"
                                  ></textarea>

                                  <div className="flex items-center gap-x-3 pt-1">
                                    <button
                                      onClick={() =>
                                        handleFeedback(diet.id, true)
                                      }
                                      disabled={isSubmittingFeedback}
                                      className="flex items-center justify-center gap-2 px-4 py-2 rounded-md font-semibold text-sm bg-[var(--color-success-bg)] text-[var(--color-success-text)] hover:bg-[var(--color-success-bg-hover)] disabled:opacity-60 disabled:cursor-not-allowed transition-colors duration-200"
                                    >
                                      {isSubmittingFeedback ? (
                                        <FaSpinner className="animate-spin" />
                                      ) : (
                                        <FaThumbsUp />
                                      )}
                                      Helpful
                                    </button>

                                    <button
                                      onClick={() =>
                                        handleFeedback(diet.id, false)
                                      }
                                      disabled={isSubmittingFeedback}
                                      className="flex items-center justify-center gap-2 px-4 py-2 rounded-md font-semibold text-sm border border-[var(--color-danger-border-subtle)] text-[var(--color-danger-text-subtle)] hover:bg-[var(--color-danger-bg)] hover:text-[var(--color-danger-text)] disabled:opacity-60 disabled:cursor-not-allowed transition-colors duration-200"
                                    >
                                      {isSubmittingFeedback ? (
                                        <FaSpinner className="animate-spin" />
                                      ) : (
                                        <FaThumbsDown />
                                      )}
                                      Not Helpful
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="text-center py-16 bg-[var(--color-bg-app)] rounded-xl border-2 border-dashed border-[var(--color-border-default)]">
                        <p className="text-[var(--color-text-default)]">
                          No diet plans available. Generate a new one to get
                          started.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* ── APPOINTMENTS & HISTORY TAB ── */}
                {activeTab === "appointments" && (
                  <div className="space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-2xl bg-[var(--color-bg-app)] border-2 border-[var(--color-border-default)]">
                      <div>
                        <h3 className="text-lg font-bold text-[var(--color-text-strong)] flex items-center gap-2">
                          <Clock className="text-[var(--color-primary)]" size={20} />
                          Patient Consultations & Appointment History
                        </h3>
                        <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                          Review past and upcoming consultation sessions, manage clinical notes, and track dietary recommendations.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={fetchAppointments}
                        disabled={loadingAppointments}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[var(--color-text-strong)] bg-[var(--color-bg-surface)] border border-[var(--color-border-default)] hover:border-[var(--color-border-hover)] transition-all cursor-pointer shadow-2xs self-start sm:self-auto disabled:opacity-50"
                      >
                        <RefreshCw size={13} className={loadingAppointments ? "animate-spin" : ""} />
                        Refresh History
                      </button>
                    </div>

                    {loadingAppointments ? (
                      <div className="py-16 text-center space-y-3">
                        <div className="w-9 h-9 border-3 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin mx-auto" />
                        <p className="text-xs text-[var(--color-text-muted)] font-semibold">
                          Loading patient consultation history...
                        </p>
                      </div>
                    ) : patientAppointments.length === 0 ? (
                      <div className="text-center py-16 px-4 bg-[var(--color-bg-app)] rounded-2xl border-2 border-dashed border-[var(--color-border-default)]">
                        <Calendar className="w-10 h-10 mx-auto mb-2 text-[var(--color-text-muted)] opacity-50" />
                        <h4 className="text-base font-bold text-[var(--color-text-strong)]">
                          No Appointments Found
                        </h4>
                        <p className="text-xs text-[var(--color-text-muted)] mt-1">
                          This patient has not booked any consultations yet.
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {patientAppointments.map((appt) => {
                          const slot = appt.slot || {};
                          const isVirtual = appt.appointment_type === "VIRTUAL";
                          const isConfirmed = appt.status === "CONFIRMED";
                          const hasNotes = Boolean(appt.notes || appt.instructions);
                          const fee = appt.price || (isVirtual ? appt.online_price : appt.offline_price) || slot.price || 0;
                          const isPayAtClinic = appt.appointment_type === "IN_PERSON" && appt.offline_payment_required === false;

                          return (
                            <div
                              key={appt.id}
                              className="rounded-2xl border-2 border-[var(--color-border-default)] bg-[var(--color-bg-app)] p-5 flex flex-col justify-between shadow-xs hover:shadow-md transition-all space-y-4"
                            >
                              <div>
                                {/* Top Badges */}
                                <div className="flex items-center justify-between gap-2 mb-3">
                                  <span
                                    className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                                      isVirtual
                                        ? "bg-blue-50 text-blue-700 border border-blue-200"
                                        : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    }`}
                                  >
                                    {isVirtual ? <Video size={11} /> : <Building2 size={11} />}
                                    {isVirtual ? "Virtual Consultation" : "In-Clinic Consultation"}
                                  </span>

                                  <span
                                    className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                                      isConfirmed ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                                    }`}
                                  >
                                    {isConfirmed ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
                                    {appt.status}
                                  </span>
                                </div>

                                {/* Date & Time */}
                                <div className="p-3 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border-default)] flex items-center justify-between mb-3">
                                  <div className="flex items-center gap-2">
                                    <Clock size={15} className="text-[var(--color-primary)]" />
                                    <span className="font-extrabold text-sm text-[var(--color-text-strong)] font-[var(--font-primary)]">
                                      {slot.start_time} – {slot.end_time}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <Calendar size={13} className="text-[var(--color-text-muted)]" />
                                    <span className="text-xs font-semibold text-[var(--color-text-muted)]">
                                      {slot.date}
                                    </span>
                                  </div>
                                </div>

                                {/* Fee & Nutritionist info */}
                                <div className="grid grid-cols-2 gap-2 text-xs mb-3">
                                  <div className="p-2.5 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border-default)]">
                                    <span className="text-[10px] text-[var(--color-text-muted)] block mb-0.5 font-bold uppercase">Fee</span>
                                    <span className="font-extrabold text-[var(--color-text-strong)]">₹{fee}</span>
                                    <span className="text-[10px] text-emerald-600 block">
                                      {isPayAtClinic
                                        ? appt.payment_status === "PAID"
                                          ? "Paid at Clinic"
                                          : "Pay at Clinic (Unpaid)"
                                        : "Paid Online"}
                                    </span>
                                  </div>

                                  <div className="p-2.5 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border-default)]">
                                    <span className="text-[10px] text-[var(--color-text-muted)] block mb-0.5 font-bold uppercase">Specialist</span>
                                    <span className="font-bold text-[var(--color-text-strong)] truncate block">
                                      {appt.nutritionist_name || "Nutritionist"}
                                    </span>
                                  </div>
                                </div>

                                {/* Consultation Reason & Focus Areas */}
                                {(appt.patient_case_summary || (Array.isArray(appt.patient_medical_conditions) && appt.patient_medical_conditions.length > 0)) && (
                                  <div className="p-3 rounded-xl bg-orange-50/70 border border-orange-200 space-y-1.5 text-xs mb-3">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-orange-950 flex items-center gap-1">
                                      <FileText size={11} className="text-orange-600" /> Consultation Reason & Focus Areas
                                    </span>
                                    {appt.patient_case_summary && (
                                      <p className="text-xs text-slate-800 italic bg-white p-2 rounded-lg border border-orange-200">
                                        "{appt.patient_case_summary}"
                                      </p>
                                    )}
                                    {Array.isArray(appt.patient_medical_conditions) && appt.patient_medical_conditions.length > 0 && (
                                      <div className="flex flex-wrap items-center gap-1 pt-0.5">
                                        <span className="text-[10px] font-bold text-slate-600">Focus Areas:</span>
                                        {appt.patient_medical_conditions.map((c, i) => (
                                          <span key={i} className="px-1.5 py-0.5 rounded bg-white border border-orange-200 text-[10px] font-bold text-orange-800">
                                            {c}
                                          </span>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* Clinical Notes & Instructions Snippet */}
                                <div className="p-3 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border-default)] space-y-1.5">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] flex items-center gap-1">
                                      <FileText size={11} className="text-[var(--color-primary)]" /> Clinical Notes & Advice
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => setSelectedApptDetailId(appt.id)}
                                      className="text-[11px] font-bold text-[var(--color-primary)] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                                    >
                                      <Edit3 size={11} /> {hasNotes ? "Edit Notes" : "+ Add Notes"}
                                    </button>
                                  </div>

                                  {appt.notes ? (
                                    <p className="text-xs text-[var(--color-text-strong)] line-clamp-2 italic">
                                      "{appt.notes}"
                                    </p>
                                  ) : (
                                    <p className="text-[11px] text-[var(--color-text-muted)] italic">
                                      No clinical notes added yet. Click to write recommendations.
                                    </p>
                                  )}

                                  {appt.instructions && (
                                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium line-clamp-1 pt-1 border-t border-[var(--color-border-default)]">
                                      📋 Plan: {appt.instructions}
                                    </p>
                                  )}
                                </div>

                                {/* Patient Feedback Snippet if Available */}
                                {appt.feedbacks?.length > 0 && (
                                  <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 dark:bg-indigo-950/30 dark:border-indigo-800 space-y-1">
                                    <div className="flex items-center justify-between">
                                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-950 dark:text-indigo-200 flex items-center gap-1">
                                        <Star size={11} className="fill-amber-400 text-amber-500" /> Patient Review
                                      </span>
                                      <div className="flex items-center gap-0.5 text-xs font-black text-indigo-950 dark:text-indigo-200">
                                        ★ {appt.feedbacks[0].rating}.0
                                      </div>
                                    </div>
                                    {appt.feedbacks[0].comment && (
                                      <p className="text-xs text-[var(--color-text-strong)] italic line-clamp-2">
                                        "{appt.feedbacks[0].comment}"
                                      </p>
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* Card Action */}
                              <button
                                type="button"
                                onClick={() => setSelectedApptDetailId(appt.id)}
                                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-[var(--color-text-strong)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-primary-bg-subtle)] hover:text-[var(--color-primary)] border border-[var(--color-border-default)] hover:border-[var(--color-border-hover)] transition-all flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer"
                              >
                                <Info size={13} /> View Full Appointment Details & Edit Notes
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </main>

      {/* Diet Plan Generation Start Date Selection Modal */}
      <AnimatePresence>
        {isGenerateModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm font-[var(--font-secondary)]"
            onClick={() => !isGenerating && setIsGenerateModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 15 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-[var(--color-bg-surface)] border-2 border-[var(--color-border-default)] rounded-3xl shadow-2xl p-6 sm:p-7 space-y-6"
            >
              {/* Header */}
              <div className="flex items-start justify-between pb-4 border-b border-[var(--color-border-default)]">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-2xl bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-extrabold font-[var(--font-primary)] text-[var(--color-text-strong)]">
                      Generate AI Diet Plan
                    </h3>
                    <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                      Select when this patient's 3-day meal plan should begin
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => setIsGenerateModalOpen(false)}
                  className="p-1.5 rounded-xl text-[var(--color-text-muted)] hover:text-[var(--color-text-strong)] hover:bg-[var(--color-bg-interactive-subtle)] transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Quick Preset Buttons */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                  Quick Select Start Date
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { label: "Today", offset: 0, icon: Sun },
                    { label: "Tomorrow", offset: 1, icon: CalendarCheck },
                    { label: "In 2 Days", offset: 2, icon: Calendar },
                  ].map((preset) => {
                    const presetDate = getLocalDateStr(preset.offset);
                    const isSelected = selectedStartDate === presetDate;
                    const dateObj = new Date(presetDate + "T00:00:00");
                    const dateLabel = dateObj.toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    });
                    const IconComponent = preset.icon;

                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setSelectedStartDate(presetDate)}
                        className={`flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition-all cursor-pointer ${
                          isSelected
                            ? "bg-[var(--color-primary)]/10 border-[var(--color-primary)] text-[var(--color-primary)] shadow-sm"
                            : "bg-[var(--color-bg-app)] border-[var(--color-border-default)] text-[var(--color-text-default)] hover:border-[var(--color-border-focus)] hover:bg-[var(--color-bg-interactive-subtle)]"
                        }`}
                      >
                        <IconComponent className="w-4 h-4 mb-1.5" />
                        <span className="text-xs font-bold">{preset.label}</span>
                        <span className={`text-[11px] font-medium mt-0.5 ${isSelected ? "text-[var(--color-primary)] font-semibold" : "text-[var(--color-text-muted)]"}`}>
                          {dateLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Date Picker */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                    Or Pick Custom Date
                  </label>
                  <span className="text-[11px] text-[var(--color-text-muted)] font-medium">
                    (Past dates blocked)
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="date"
                    min={getLocalDateStr(0)}
                    value={selectedStartDate}
                    onChange={(e) => setSelectedStartDate(e.target.value)}
                    className="w-full px-4 py-3 bg-[var(--color-bg-app)] border-2 border-[var(--color-border-default)] rounded-2xl text-sm font-semibold text-[var(--color-text-strong)] focus:border-[var(--color-primary)] outline-none transition-all cursor-pointer"
                  />
                </div>

                {/* Validation message if past date is selected */}
                {selectedStartDate && selectedStartDate < getLocalDateStr(0) && (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-semibold"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Past dates are blocked. Please select today or a future date.</span>
                  </motion.div>
                )}
              </div>

              {/* Schedule Preview Card */}
              {selectedStartDate && selectedStartDate >= getLocalDateStr(0) && (() => {
                const sDate = new Date(selectedStartDate + "T00:00:00");
                const eDate = new Date(sDate.getTime() + 2 * 24 * 60 * 60 * 1000);
                const sDateStr = sDate.toLocaleDateString(undefined, {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                });
                const eDateStr = eDate.toLocaleDateString(undefined, {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                });

                const todayStr = getLocalDateStr(0);
                const tomorrowStr = getLocalDateStr(1);
                let timingBadge = {
                  text: `Starts in ${Math.round((sDate - new Date(todayStr + "T00:00:00")) / (24 * 60 * 60 * 1000))} days`,
                  cls: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
                };
                if (selectedStartDate === todayStr) {
                  timingBadge = {
                    text: "Starts Today",
                    cls: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
                  };
                } else if (selectedStartDate === tomorrowStr) {
                  timingBadge = {
                    text: "Starts Tomorrow",
                    cls: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
                  };
                }

                return (
                  <div className="p-4 rounded-2xl bg-[var(--color-bg-app)] border-2 border-[var(--color-border-default)] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold font-[var(--font-primary)] text-[var(--color-text-strong)] flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                        Plan Timeline (3 Days)
                      </span>
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${timingBadge.cls}`}>
                        {timingBadge.text}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                      <div className="p-2.5 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border-default)]">
                        <span className="block text-[10px] uppercase font-bold text-[var(--color-text-muted)]">
                          Start Date (Day 1)
                        </span>
                        <span className="font-bold text-[var(--color-text-strong)] mt-0.5 block truncate">
                          {sDateStr}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border-default)]">
                        <span className="block text-[10px] uppercase font-bold text-[var(--color-text-muted)]">
                          End Date (Day 3)
                        </span>
                        <span className="font-bold text-[var(--color-text-strong)] mt-0.5 block truncate">
                          {eDateStr}
                        </span>
                      </div>
                    </div>

                    <p className="text-[11px] text-[var(--color-text-muted)] leading-relaxed">
                      AI will customize nutrients and schedule meals starting precisely from <strong>{sDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</strong> onwards.
                    </p>
                  </div>
                );
              })()}

              {/* Modal Footer / Actions */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--color-border-default)]">
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => setIsGenerateModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-[var(--color-text-muted)] hover:bg-[var(--color-bg-interactive-subtle)] hover:text-[var(--color-text-strong)] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={
                    isGenerating ||
                    !selectedStartDate ||
                    selectedStartDate < getLocalDateStr(0)
                  }
                  onClick={() => handleGenerateDiet(selectedStartDate)}
                  className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-extrabold text-[var(--color-text-on-primary)] transition-all shadow-md cursor-pointer ${
                    isGenerating ||
                    !selectedStartDate ||
                    selectedStartDate < getLocalDateStr(0)
                      ? "bg-[var(--color-bg-interactive-subtle)] opacity-60 cursor-not-allowed text-[var(--color-text-muted)]"
                      : "bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] hover:shadow-lg hover:-translate-y-0.5"
                  }`}
                >
                  {isGenerating ? (
                    <FaSpinner className="animate-spin text-sm" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>
                    {isGenerating
                      ? "Generating Plan..."
                      : selectedStartDate
                      ? `Generate for ${new Date(selectedStartDate + "T00:00:00").toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
                      : "Generate Plan"}
                  </span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Appointment Details & Notes Modal */}
      <AppointmentDetailModal
        appointmentId={selectedApptDetailId}
        isOpen={Boolean(selectedApptDetailId)}
        onClose={() => setSelectedApptDetailId(null)}
        userRole="nutritionist"
        onNotesSaved={fetchAppointments}
      />

      {/* Upload & Add Patient Lab Report Modal */}
      <AnimatePresence>
        {isAddReportModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ duration: 0.2 }}
              className="bg-[var(--color-bg-surface)] border-2 border-[var(--color-border-default)] rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden my-auto"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--color-border-default)] bg-[var(--color-bg-app)]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[var(--color-primary-bg-subtle)] text-[var(--color-primary)] flex items-center justify-center">
                    <FaFileMedicalAlt size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold font-[var(--font-primary)] text-[var(--color-text-strong)]">
                      Upload Patient Lab Report
                    </h3>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      Record diagnostic documents and biomarker metrics for {profile?.full_name || "patient"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCloseAddReportModal}
                  disabled={isSubmittingReport}
                  className="p-2 rounded-lg text-[var(--color-text-muted)] hover:text-[var(--color-text-strong)] hover:bg-[var(--color-bg-interactive-subtle)] transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Modal Form Body */}
              <form onSubmit={handleCreateLabReport} className="flex flex-col flex-1 overflow-hidden">
                <div className="overflow-y-auto p-6 space-y-6 flex-1">
                  {/* Top Bar: Date & File Upload */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Report Date */}
                    <div>
                      <label className="block text-xs font-bold text-[var(--color-text-strong)] uppercase tracking-wider mb-2">
                        Report Date <span className="text-[var(--color-danger-text)]">*</span>
                      </label>
                      <input
                        type="date"
                        value={newReportDate}
                        onChange={(e) => setNewReportDate(e.target.value)}
                        max={new Date().toISOString().split("T")[0]}
                        required
                        className="w-full bg-[var(--color-bg-app)] border-2 border-[var(--color-border-default)] rounded-xl px-3.5 py-2.5 text-sm text-[var(--color-text-strong)] focus:outline-none focus:border-[var(--color-primary)] transition-all font-medium"
                      />
                      <p className="text-[11px] text-[var(--color-text-muted)] mt-1">
                        Date when diagnostic tests were conducted
                      </p>
                    </div>

                    {/* Report File Upload */}
                    <div>
                      <label className="block text-xs font-bold text-[var(--color-text-strong)] uppercase tracking-wider mb-2">
                        Lab Report Document (PDF / Image)
                      </label>
                      <div className="relative">
                        <input
                          type="file"
                          id="new-report-file-input"
                          accept=".pdf,image/png,image/jpeg,image/webp"
                          onChange={handleNewReportFileChange}
                          className="hidden"
                        />
                        {newReportFile ? (
                          <div className="flex items-center justify-between p-2.5 bg-[var(--color-primary-bg-subtle)] border-2 border-[var(--color-primary)]/30 rounded-xl">
                            <div className="flex items-center gap-2 overflow-hidden">
                              <FileText className="w-5 h-5 text-[var(--color-primary)] flex-shrink-0" />
                              <span className="text-xs font-semibold text-[var(--color-text-strong)] truncate">
                                {newReportFile.name}
                              </span>
                              <span className="text-[10px] text-[var(--color-text-muted)] flex-shrink-0">
                                ({(newReportFile.size / (1024 * 1024)).toFixed(2)} MB)
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setNewReportFile(null)}
                              className="text-[var(--color-text-muted)] hover:text-[var(--color-danger-text)] p-1 transition-colors cursor-pointer"
                              title="Remove file"
                            >
                              <X size={16} />
                            </button>
                          </div>
                        ) : (
                          <label
                            htmlFor="new-report-file-input"
                            className="flex items-center justify-center gap-2 w-full p-2.5 bg-[var(--color-bg-app)] border-2 border-dashed border-[var(--color-border-default)] hover:border-[var(--color-primary)] rounded-xl text-xs font-semibold text-[var(--color-primary)] cursor-pointer transition-all hover:bg-[var(--color-primary-bg-subtle)]"
                          >
                            <UploadCloud size={16} />
                            <span>Attach Document (PDF, JPG, PNG &lt;10MB)</span>
                          </label>
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--color-text-muted)] mt-1">
                        Optional: File will be securely stored and downloadable
                      </p>
                    </div>
                  </div>

                  {/* Biomarkers Categorized Form */}
                  <div className="space-y-5">
                    <div className="border-b border-[var(--color-border-default)] pb-2">
                      <h4 className="text-sm font-extrabold text-[var(--color-text-strong)] uppercase tracking-wider">
                        Biomarker Measurements & Test Results
                      </h4>
                      <p className="text-xs text-[var(--color-text-muted)]">
                        Enter any available biomarkers below. Fields left blank will be recorded as unmeasured.
                      </p>
                    </div>

                    {LAB_REPORT_FIELDS_DEF.map((section) => (
                      <div key={section.category} className="bg-[var(--color-bg-app)] p-4 rounded-xl border border-[var(--color-border-default)]">
                        <h5 className="text-xs font-bold text-[var(--color-primary)] uppercase tracking-wider mb-3">
                          {section.category}
                        </h5>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                          {section.fields.map((field) => (
                            <div key={field.key}>
                              <label className="block text-[11px] font-semibold text-[var(--color-text-muted)] uppercase tracking-wide mb-1">
                                {field.label} <span className="text-[10px] lowercase text-[var(--color-text-subtle)] font-normal">({field.unit})</span>
                              </label>
                              <input
                                type="number"
                                step="any"
                                value={newReportBiomarkers[field.key] || ""}
                                onChange={(e) => handleBiomarkerInputChange(field.key, e.target.value)}
                                placeholder={field.placeholder}
                                className="w-full bg-[var(--color-bg-surface)] border border-[var(--color-border-default)] rounded-lg px-3 py-1.5 text-sm text-[var(--color-text-strong)] focus:outline-none focus:border-[var(--color-primary)] transition-all font-medium"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Modal Footer */}
                <div className="flex items-center justify-between px-6 py-4 border-t border-[var(--color-border-default)] bg-[var(--color-bg-app)]">
                  <button
                    type="button"
                    onClick={() => setNewReportBiomarkers({})}
                    disabled={isSubmittingReport}
                    className="text-xs font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-text-strong)] transition-colors cursor-pointer"
                  >
                    Clear Biomarkers
                  </button>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleCloseAddReportModal}
                      disabled={isSubmittingReport}
                      className="px-4 py-2 rounded-xl text-sm font-semibold bg-[var(--color-bg-surface)] border border-[var(--color-border-default)] text-[var(--color-text-default)] hover:bg-[var(--color-bg-interactive-subtle)] transition-all cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingReport}
                      className="flex items-center justify-center gap-2 px-5 py-2 rounded-xl text-sm font-bold bg-[var(--color-primary)] text-[var(--color-text-on-primary)] hover:bg-[var(--color-primary-hover)] shadow-sm hover:shadow-md transition-all disabled:opacity-50 cursor-pointer min-w-[140px]"
                    >
                      {isSubmittingReport ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Saving...</span>
                        </>
                      ) : (
                        <>
                          <Check size={16} />
                          <span>Save Report</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── DIET PLAN TARGET MEALS MODAL POPUP ── */}
      {targetMealsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setTargetMealsModal(null)}
        >
          <div
            className="relative w-full max-w-3xl bg-[var(--color-bg-surface)] border-2 border-[var(--color-border-default)] rounded-2xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-[var(--color-border-default)] flex items-center justify-between bg-[var(--color-bg-app)]">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-orange-500/15 text-orange-500 shrink-0">
                  <Utensils size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-[var(--color-text-strong)] font-[var(--font-primary)]">
                      Diet Plan Target Meals
                    </h3>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[var(--color-primary)]/15 text-[var(--color-primary)] border border-[var(--color-primary)]/25">
                      {targetMealsModal.target.planLabel}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                    Prescribed meal schedule & target portions for {targetMealsModal.date}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setTargetMealsModal(null)}
                className="p-2 rounded-lg text-[var(--color-text-muted)] hover:text-[var(--color-text-strong)] hover:bg-[var(--color-bg-surface)] transition-colors"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            {/* Target & Consumed Summary Bar */}
            <div className="p-4 bg-gradient-to-r from-orange-500/10 via-cyan-500/5 to-transparent border-b border-[var(--color-border-default)] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                <div className="flex items-center gap-1.5">
                  <Flame size={16} className="text-orange-500 shrink-0" />
                  <span className="text-[var(--color-text-muted)]">Calories:</span>
                  <span className="font-bold text-sm text-[var(--color-text-strong)]">
                    {targetMealsModal.consumedCalories} kcal
                  </span>
                  <span className="text-[var(--color-text-muted)]">/</span>
                  <span className="font-bold text-sm text-orange-600 dark:text-orange-400">
                    {targetMealsModal.target.calories} kcal
                  </span>
                  <span className="ml-1 px-2 py-0.5 rounded-full bg-[var(--color-bg-surface)] border border-[var(--color-border-default)] font-semibold text-[11px] text-[var(--color-text-strong)]">
                    {Math.round((targetMealsModal.consumedCalories / (targetMealsModal.target.calories || 1)) * 100)}%
                  </span>
                </div>

                {targetMealsModal.waterTargetMl > 0 && (
                  <div className="flex items-center gap-1.5 sm:pl-3 sm:border-l sm:border-[var(--color-border-default)]">
                    <Droplets size={16} className="text-cyan-500 shrink-0" />
                    <span className="text-[var(--color-text-muted)]">Water:</span>
                    <span className="font-bold text-sm text-[var(--color-text-strong)]">
                      {targetMealsModal.waterTargetMl >= 1000
                        ? `${((targetMealsModal.consumedWaterMl || 0) / 1000).toFixed(1)}`
                        : `${targetMealsModal.consumedWaterMl || 0}`}
                    </span>
                    <span className="text-[var(--color-text-muted)]">/</span>
                    <span className="font-bold text-sm text-cyan-600 dark:text-cyan-400">
                      {targetMealsModal.waterTargetMl >= 1000
                        ? `${(targetMealsModal.waterTargetMl / 1000).toFixed(1)} L`
                        : `${targetMealsModal.waterTargetMl} ml`}
                    </span>
                    <span className="ml-1 px-2 py-0.5 rounded-full bg-[var(--color-bg-surface)] border border-[var(--color-border-default)] font-semibold text-[11px] text-[var(--color-text-strong)]">
                      {Math.round(((targetMealsModal.consumedWaterMl || 0) / targetMealsModal.waterTargetMl) * 100)}%
                    </span>
                  </div>
                )}
              </div>
              <div className="text-[11px] text-[var(--color-text-muted)] font-medium">
                Target Macros: <strong className="text-[var(--color-text-strong)]">{targetMealsModal.target.protein}g Protein</strong> • <strong className="text-[var(--color-text-strong)]">{targetMealsModal.target.carbs}g Carbs</strong> • <strong className="text-[var(--color-text-strong)]">{targetMealsModal.target.fats}g Fats</strong>
              </div>
            </div>

            {/* Planned Meals Cards List */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {targetMealsModal.target.plannedMeals.map((pm, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-[var(--color-bg-app)] border border-[var(--color-border-default)] shadow-sm hover:border-[var(--color-primary)]/40 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 px-2.5 py-0.5 rounded-full ${
                        mealTypeStyles[pm.slot?.toLowerCase().replace(/ /g, "-")] || "text-[var(--color-primary)] bg-[var(--color-primary)]/10"
                      }`}>
                        {mealTypeIcons[pm.slot?.toLowerCase().replace(/ /g, "-")] || <Utensils size={12} />}
                        {pm.slot}
                      </span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20">
                        {pm.calories} kcal
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-[var(--color-text-strong)] mb-1">
                      {pm.food_name}
                    </p>
                    {pm.quantity && (
                      <p className="text-xs text-[var(--color-text-muted)] mb-2">
                        Qty: <strong className="text-[var(--color-text-default)] font-normal">{pm.quantity}</strong>
                      </p>
                    )}
                    <div className="flex items-center gap-3 text-xs pt-2 border-t border-[var(--color-border-default)]/60 text-[var(--color-text-muted)]">
                      <span>Protein: <strong className="text-[var(--color-text-strong)]">{pm.protein}g</strong></span>
                      <span>Carbs: <strong className="text-[var(--color-text-strong)]">{pm.carbs}g</strong></span>
                      <span>Fats: <strong className="text-[var(--color-text-strong)]">{pm.fats}g</strong></span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-3.5 px-5 border-t border-[var(--color-border-default)] bg-[var(--color-bg-app)] flex justify-end">
              <button
                onClick={() => setTargetMealsModal(null)}
                className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-white text-xs font-bold hover:bg-[var(--color-primary-hover)] transition-colors shadow-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <QuickTools
        onOpenAssistant={handleOpenAssistant}
        onOpenGuide={() => {
          setToolboxTab("guide");
          setToolboxOpen(true);
        }}
        onOpenNutrition={handleOpenNutritionSearch}
        onOpenChat={handleOpenQuickChat}
      />

      <FloatingQuickToolbox
        isOpen={toolboxOpen}
        onClose={() => setToolboxOpen(false)}
        initialTab={toolboxTab}
        selectedPatient={profile}
        isMinimized={toolboxMinimized}
        setIsMinimized={setToolboxMinimized}
      />
    </div>
  );
};

export default PatientDetailsPage;