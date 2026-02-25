/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { 
  BookOpen, 
  ChevronDown, 
  Filter,
  CheckCircle2, 
  X, 
  Sparkles,
  RotateCcw,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { ALL_QUESTIONS, CATEGORIES, DIFFICULTIES } from './data/questions';
import { Question } from './types';
import { GoogleGenAI } from "@google/genai";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState('全部');
  const [selectedDifficulty, setSelectedDifficulty] = useState('全部难度');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [aiExplanation, setAiExplanation] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [sessionQuestions, setSessionQuestions] = useState<Question[]>([]);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);

  // Initialize or reset session
  const startNewSession = (questionsToUse?: Question[]) => {
    let source = questionsToUse || ALL_QUESTIONS;
    let filtered = source;
    if (selectedCategory !== '全部') {
      filtered = filtered.filter(q => q.category === selectedCategory);
    }
    if (selectedDifficulty !== '全部难度') {
      filtered = filtered.filter(q => q.difficulty === selectedDifficulty);
    }
    
    // Shuffle and pick 5
    const shuffled = [...filtered].sort(() => 0.5 - Math.random()).slice(0, 5);
    setSessionQuestions(shuffled);
    setCurrentIndex(0);
    setSelectedOption(null);
    setIsSubmitted(false);
    setAiExplanation(null);
    setScore(0);
    setShowResult(false);
  };

  useEffect(() => {
    startNewSession();
  }, [selectedCategory, selectedDifficulty]);

  const currentQuestion = sessionQuestions[currentIndex];
  const progress = sessionQuestions.length > 0 ? ((currentIndex + (isSubmitted ? 1 : 0)) / sessionQuestions.length) * 100 : 0;

  const handleSubmit = () => {
    if (selectedOption) {
      setIsSubmitted(true);
      if (selectedOption === currentQuestion.answer) {
        setScore(prev => prev + 1);
      }
    }
  };

  const handleNext = () => {
    if (currentIndex < sessionQuestions.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setSelectedOption(null);
      setIsSubmitted(false);
      setAiExplanation(null);
    } else {
      setShowResult(true);
    }
  };

  const generateAiQuestions = async () => {
    setIsAiLoading(true);
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `你是一位专业的高中英语老师。请生成5道关于"${selectedCategory}"分类、难度为"${selectedDifficulty}"的英语语法选择题。
        请严格按照以下 JSON 格式返回，不要包含任何其他文字：
        [
          {
            "id": "ai-1",
            "type": "multiple-choice",
            "category": "${selectedCategory}",
            "difficulty": "${selectedDifficulty}",
            "question": "题目内容",
            "options": ["选项A", "选项B", "选项C", "选项D"],
            "answer": "正确选项的内容",
            "explanation": "详细解析"
          }
        ]`,
      });
      
      const text = response.text.replace(/```json|```/g, '').trim();
      const newQuestions = JSON.parse(text);
      setSessionQuestions(newQuestions);
      setCurrentIndex(0);
      setSelectedOption(null);
      setIsSubmitted(false);
      setAiExplanation(null);
      setScore(0);
      setShowResult(false);
    } catch (error) {
      console.error("AI Generation Error:", error);
      alert("AI 生成题目失败，请稍后再试。");
    } finally {
      setIsAiLoading(false);
    }
  };

  const askGemini = async () => {
    if (!currentQuestion) return;
    setIsAiLoading(true);
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `你是一位专业的高中英语老师。请针对以下题目提供详细、易懂的深度讲解：\n\n题目：${currentQuestion.question}\n选项：${currentQuestion.options?.join(', ')}\n正确答案：${currentQuestion.answer}\n解析：${currentQuestion.explanation}`,
      });
      setAiExplanation(response.text || "抱歉，我暂时无法生成解释。");
    } catch (error) {
      console.error("Gemini Error:", error);
      setAiExplanation("AI 服务暂时不可用，请稍后再试。");
    } finally {
      setIsAiLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F6F9] text-[#2D3748] font-sans flex flex-col items-center py-10 px-4">
      {/* Header */}
      <div className="w-full max-w-5xl flex flex-col items-start mb-8">
        <div className="flex items-center gap-3 mb-1">
          <BookOpen className="text-[#48BB78]" size={32} />
          <h1 className="text-3xl font-bold text-[#1A202C]">语法 <span className="text-[#48BB78]">达人</span></h1>
        </div>
        <p className="text-[#718096] text-sm ml-11">高中英语语法互动练习</p>
      </div>

      {/* Filters */}
      <div className="w-full max-w-5xl flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
          <span className="text-[#718096] text-sm font-medium whitespace-nowrap mr-2">语法分类：</span>
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "px-4 py-1.5 rounded-full text-sm font-medium transition-all whitespace-nowrap",
                selectedCategory === cat 
                  ? "bg-[#1A202C] text-white shadow-md" 
                  : "bg-white text-[#4A5568] border border-[#E2E8F0] hover:border-[#CBD5E0]"
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative flex items-center">
          <div className="absolute left-3 text-[#A0AEC0] pointer-events-none">
            <Filter size={16} />
          </div>
          <select 
            value={selectedDifficulty}
            onChange={(e) => setSelectedDifficulty(e.target.value)}
            className="appearance-none bg-white border border-[#E2E8F0] rounded-xl pl-10 pr-10 py-2 text-sm font-medium text-[#4A5568] focus:outline-none focus:ring-2 focus:ring-[#48BB78]/20 transition-all cursor-pointer shadow-sm"
          >
            {DIFFICULTIES.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
          <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A0AEC0] pointer-events-none" />
        </div>
      </div>

      {/* Progress */}
      <div className="w-full max-w-5xl mb-8">
        <div className="flex justify-between items-end mb-2">
          <span className="text-[#A0AEC0] text-sm font-medium">第 {currentIndex + 1} 题 / 共 {sessionQuestions.length} 题</span>
          <span className="text-[#A0AEC0] text-sm font-medium">已完成 {Math.round(progress)}%</span>
        </div>
        <div className="w-full h-2 bg-[#E2E8F0] rounded-full overflow-hidden">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            className="h-full bg-[#48BB78]"
          />
        </div>
      </div>

      {/* Question Card */}
      <div className="w-full max-w-5xl bg-white rounded-[32px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-[#EDF2F7] p-10 lg:p-16 relative min-h-[500px] flex flex-col">
        {showResult ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center flex-1 text-center"
          >
            <div className="w-24 h-24 bg-[#F0FFF4] rounded-full flex items-center justify-center mb-6">
              <CheckCircle2 size={48} className="text-[#48BB78]" />
            </div>
            <h2 className="text-3xl font-bold text-[#1A202C] mb-2">练习完成！</h2>
            <p className="text-[#718096] mb-8 text-lg">
              你的得分：<span className="text-[#48BB78] font-bold">{score}</span> / {sessionQuestions.length}
            </p>
            
            <div className="flex flex-wrap gap-4 justify-center">
              <button 
                onClick={() => startNewSession()}
                className="px-8 py-4 bg-[#1A202C] text-white rounded-2xl font-bold hover:bg-[#2D3748] transition-all shadow-lg flex items-center gap-2"
              >
                <RotateCcw size={20} /> 刷新题目 (从题库)
              </button>
              <button 
                onClick={generateAiQuestions}
                className="px-8 py-4 bg-[#48BB78] text-white rounded-2xl font-bold hover:bg-[#38A169] transition-all shadow-lg flex items-center gap-2"
              >
                <Sparkles size={20} /> AI 生成新题
              </button>
            </div>
          </motion.div>
        ) : currentQuestion ? (
          <>
            <div className="flex gap-2 mb-8">
              <span className="px-3 py-1 bg-[#EBF4FF] text-[#3182CE] text-xs font-bold rounded-full">{currentQuestion.difficulty}</span>
              <span className="px-3 py-1 bg-[#F7FAFC] text-[#718096] text-xs font-bold rounded-full border border-[#E2E8F0]">{currentQuestion.category}</span>
            </div>

            <div className="mb-12 relative">
              <div className="flex flex-col items-center md:items-start">
                <div className="flex items-center gap-4 w-full mb-4">
                  <div className="hidden md:block w-16 h-[1px] bg-[#CBD5E0]"></div>
                  <h2 className="text-2xl lg:text-3xl font-bold text-[#1A202C] leading-tight text-center md:text-left flex-1 md:flex-none">
                    {currentQuestion.question}
                  </h2>
                </div>
                <div className="hidden md:block w-24 h-[1px] bg-[#CBD5E0] ml-20"></div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-12">
              {currentQuestion.options?.map((option) => {
                const isCorrect = option === currentQuestion.answer;
                const isSelected = selectedOption === option;
                
                return (
                  <button
                    key={option}
                    disabled={isSubmitted}
                    onClick={() => setSelectedOption(option)}
                    className={cn(
                      "flex items-center px-6 py-5 rounded-2xl border-2 text-lg font-medium transition-all text-left",
                      !isSubmitted && !isSelected && "border-[#EDF2F7] hover:border-[#48BB78]/30 hover:bg-[#F0FFF4]/30",
                      !isSubmitted && isSelected && "border-[#48BB78] bg-[#F0FFF4] text-[#2F855A]",
                      isSubmitted && isCorrect && "border-[#48BB78] bg-[#F0FFF4] text-[#2F855A]",
                      isSubmitted && isSelected && !isCorrect && "border-[#F56565] bg-[#FFF5F5] text-[#C53030]",
                      isSubmitted && !isSelected && !isCorrect && "border-[#F7FAFC] opacity-40"
                    )}
                  >
                    {option}
                  </button>
                );
              })}
            </div>

            <div className="mt-auto flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex-1">
                <AnimatePresence>
                  {isSubmitted && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-[#F7FAFC] border border-[#E2E8F0] rounded-2xl p-6"
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <CheckCircle2 size={18} className="text-[#48BB78]" />
                        <span className="font-bold text-[#2D3748]">解析：</span>
                      </div>
                      <p className="text-[#4A5568] text-sm leading-relaxed mb-4">{currentQuestion.explanation}</p>
                      <button 
                        onClick={askGemini}
                        className="flex items-center gap-2 text-[#48BB78] text-sm font-bold hover:underline"
                      >
                        <Sparkles size={16} /> AI 深度讲解
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex gap-4">
                {!isSubmitted ? (
                  <button
                    disabled={!selectedOption}
                    onClick={handleSubmit}
                    className={cn(
                      "px-10 py-4 rounded-2xl font-bold text-lg transition-all shadow-lg",
                      selectedOption 
                        ? "bg-[#48BB78] text-white hover:bg-[#38A169] hover:-translate-y-0.5" 
                        : "bg-[#C6F6D5] text-white cursor-not-allowed"
                    )}
                  >
                    提交答案
                  </button>
                ) : (
                  <button
                    onClick={handleNext}
                    className="px-10 py-4 bg-[#1A202C] text-white rounded-2xl font-bold text-lg hover:bg-[#2D3748] transition-all shadow-lg flex items-center gap-2"
                  >
                    {currentIndex === sessionQuestions.length - 1 ? '查看结果' : '下一题'}
                    <ChevronRight size={20} />
                  </button>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center flex-1 text-center">
            <Filter size={48} className="text-[#CBD5E0] mb-4" />
            <h3 className="text-xl font-bold text-[#4A5568] mb-2">暂无符合条件的题目</h3>
            <p className="text-[#718096] mb-6">尝试更换分类或难度</p>
            <button 
              onClick={() => { setSelectedCategory('全部'); setSelectedDifficulty('全部难度'); }}
              className="px-6 py-2 bg-[#48BB78] text-white rounded-xl font-bold"
            >
              重置筛选
            </button>
          </div>
        )}
      </div>

      {/* AI Modal */}
      <AnimatePresence>
        {aiExplanation && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white w-full max-w-2xl rounded-[32px] shadow-2xl overflow-hidden"
            >
              <div className="p-6 bg-[#1A202C] text-white flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold">
                  <Sparkles size={20} className="text-[#48BB78]" />
                  AI 深度讲解
                </div>
                <button onClick={() => setAiExplanation(null)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                  <X size={24} />
                </button>
              </div>
              <div className="p-10 max-h-[70vh] overflow-y-auto prose prose-slate max-w-none">
                <Markdown>{aiExplanation}</Markdown>
              </div>
              <div className="p-6 bg-[#F7FAFC] border-t border-[#E2E8F0] flex justify-end">
                <button 
                  onClick={() => setAiExplanation(null)}
                  className="px-8 py-3 bg-[#1A202C] text-white rounded-2xl font-bold hover:bg-[#2D3748] transition-all"
                >
                  我知道了
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Loading Overlay */}
      <AnimatePresence>
        {isAiLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-white/60 backdrop-blur-md z-[60] flex items-center justify-center"
          >
            <div className="flex flex-col items-center gap-4">
              <div className="w-12 h-12 border-4 border-[#E2E8F0] border-t-[#48BB78] rounded-full animate-spin"></div>
              <p className="font-bold text-[#1A202C]">AI 老师正在准备讲解...</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="mt-12 text-[#A0AEC0] text-sm font-medium">
        &copy; 2026 语法达人. 专为高中生打造。
      </footer>
    </div>
  );
}
