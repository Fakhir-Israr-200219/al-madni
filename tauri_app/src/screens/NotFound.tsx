import { useNavigate } from "react-router-dom";
import { FaHome, FaArrowLeft, FaExclamationTriangle } from "react-icons/fa";

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-xl shadow-sm border border-gray-100 p-8 text-center space-y-6">
        
        {/* ICON & BADGE */}
        <div className="relative inline-block">
          <div 
            className="w-24 h-24 mx-auto rounded-full flex items-center justify-center shadow-sm"
            style={{ background: "linear-gradient(to right, #38bdf8, #3b82f6)" }}
          >
            <span className="text-4xl font-extrabold text-white">404</span>
          </div>
          <div className="absolute -bottom-1 -right-1 bg-amber-500 text-white p-2 rounded-full shadow-md">
            <FaExclamationTriangle className="text-sm" />
          </div>
        </div>

        {/* HEADING & TEXT */}
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-gray-800">Page Not Found</h1>
          <p className="text-xs text-gray-500 leading-relaxed">
            The page or route you are looking for doesn't exist or might have been moved.
          </p>
        </div>

        {/* QUICK SEARCH / LINK PREVIEW */}
        <div className="bg-gray-50 p-3 rounded-xl border border-gray-200 text-xs text-gray-400">
          Double-check the URL or navigate back to safety.
        </div>

        {/* ACTION BUTTONS */}
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-300 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-all"
          >
            <FaArrowLeft className="text-xs" /> Go Back
          </button>

          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-semibold hover:opacity-90 transition-all shadow-sm"
            style={{ background: "linear-gradient(to right, #f97316, #ea580c)" }}
          >
            <FaHome className="text-xs" /> Go Home
          </button>
        </div>

      </div>
    </div>
  );
};

export default NotFound;