import React from 'react';
import { Shield, Loader, User, Lock } from 'lucide-react';

interface LoginProps {
  onLogin: (email: string) => Promise<void>;
  isLoading: boolean;
}

export const Login: React.FC<LoginProps> = ({ onLogin, isLoading }) => {
  return (
    <div className="min-h-screen bg-stone-100 flex flex-col items-center justify-center p-4">
      <div className="bg-white p-8 rounded-xl shadow-2xl max-w-md w-full border-t-8 border-sheriff-red text-center animate-fadeIn">
        <div className="mx-auto bg-sheriff-slate w-24 h-24 rounded-full flex items-center justify-center mb-6 shadow-lg border-4 border-white">
          <Shield size={48} className="text-sheriff-gold" />
        </div>
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Greene County SO</h1>
        <p className="text-gray-500 mb-8 font-medium">Arrest Tracking System</p>
        
        <div className="space-y-4">
          <button 
            onClick={() => onLogin('cscharpf@greenecountymo.gov')}
            className="w-full group bg-sheriff-red text-white py-4 rounded-lg font-bold shadow-md hover:bg-red-900 transition-all flex items-center justify-center gap-3 transform active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
            disabled={isLoading}
          >
            {isLoading ? <Loader className="animate-spin" size={24} /> : <Lock size={24} className="group-hover:scale-110 transition-transform" />}
            <span className="text-lg">Admin Login</span>
          </button>
          
          <div className="relative flex items-center py-2">
            <div className="flex-grow border-t border-gray-200"></div>
            <span className="flex-shrink-0 mx-4 text-gray-400 text-xs uppercase font-bold">OR</span>
            <div className="flex-grow border-t border-gray-200"></div>
          </div>

          <button 
            onClick={() => onLogin('viewer@gcso.gov')}
            className="w-full group bg-white border-2 border-sheriff-gold text-sheriff-dark py-4 rounded-lg font-bold hover:bg-yellow-50 transition-all flex items-center justify-center gap-3 transform active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
            disabled={isLoading}
          >
            {isLoading ? <Loader className="animate-spin" size={24} /> : <User size={24} className="group-hover:scale-110 transition-transform text-sheriff-gold" />}
            <span className="text-lg">Viewer Login</span>
          </button>
        </div>
        
        <div className="mt-8 pt-6 border-t border-gray-100">
          <p className="text-xs text-gray-400 font-semibold tracking-wide uppercase">Restricted Access • Official Use Only</p>
        </div>
      </div>
    </div>
  );
};