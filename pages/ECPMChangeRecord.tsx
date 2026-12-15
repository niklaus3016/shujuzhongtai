import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, Calendar, TrendingUp, RefreshCw, Download, X } from 'lucide-react';
import { request } from '../services/api';

interface ECPMRecord {
  id: string;
  startTime: string;
  endTime: string;
  averageECPM: number;
  count: number;
  csjAverageECPM?: number;
  csjCount?: number;
  baiduAverageECPM?: number;
  baiduCount?: number;
  createdAt?: string;
  date?: string;
}

interface ECPMChangeRecordProps {
  onBack: () => void;
}

const COLORS = {
  total: '#1E40AF',   // 蓝 —— 全量（保持原样）
  csj:   '#F59E0B',   // 橙 —— csj（穿山甲品牌色）
  baidu: '#10B981',   // 绿 —— 百度
};

// 与 Dashboard 保持一致：>120 绿 / >=60 黄 / <60 红
const ecpmColor = (v: number) =>
  v > 120 ? 'text-[#10B981]' : v >= 60 ? 'text-[#F59E0B]' : 'text-[#EF4444]';

const LineChartSimple: React.FC<{
  data: { time: string; total: number; csj: number; baidu: number }[];
}> = ({ data }) => {
  const padding = { top: 20, right: 20, bottom: 30, left: 40 };
  const width = 400;
  const height = 200;
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const totalMinutes = 24 * 60;

  const { minVal, maxVal, totalPts, csjPts, baiduPts } = useMemo(() => {
    if (data.length === 0) return { minVal: 0, maxVal: 100, totalPts: [], csjPts: [], baiduPts: [] };

    const allVals: number[] = [];
    data.forEach(d => {
      if (d.total > 0) allVals.push(d.total);
      if (d.csj > 0)   allVals.push(d.csj);
      if (d.baidu > 0) allVals.push(d.baidu);
    });
    const minVal = Math.floor(Math.min(...(allVals.length ? allVals : [0])) * 0.9);
    const maxVal = Math.ceil(Math.max(...(allVals.length ? allVals : [100])) * 1.1);
    const range = maxVal - minVal || 1;

    const bottomY = padding.top + chartHeight;
    const buildPoints = (getVal: (d: typeof data[number]) => number) =>
      data.map(d => {
        const [hour, minute] = d.time.split(':').map(Number);
        const totalTimeMinutes = hour * 60 + minute;
        const x = padding.left + (totalTimeMinutes / totalMinutes) * chartWidth;
        const v = getVal(d);
        // v<=0 时钉在 X 轴底部，避免折线跑出图外
        const y = v > 0
          ? padding.top + ((maxVal - v) / range) * chartHeight
          : bottomY;
        return { x, y, time: d.time, v };
      });

    return {
      minVal, maxVal,
      totalPts: buildPoints(d => d.total),
      csjPts:   buildPoints(d => d.csj),
      baiduPts: buildPoints(d => d.baidu),
    };
  }, [data, chartWidth, chartHeight]);

  const toPath = (pts: { x: number; y: number; v: number }[]) => {
    // 只绘制 v > 0 的点，零值点会钉在 X 轴上但不参与连线
    const nonZero = pts.filter(p => p.v > 0);
    return nonZero.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  };

  const totalPath = toPath(totalPts);
  const csjPath   = toPath(csjPts);
  const baiduPath = toPath(baiduPts);

  const totalAreaPath = useMemo(() => {
    // 填充区也只跟随 v > 0 的点
    const nonZero = totalPts.filter(p => p.v > 0);
    if (nonZero.length === 0) return '';
    const bottomY = padding.top + chartHeight;
    const line = nonZero.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    const area = ` ${nonZero[nonZero.length - 1].x} ${bottomY} L ${nonZero[0].x} ${bottomY} Z`;
    return line + area;
  }, [totalPts, chartHeight]);

  const yTicks = useMemo(() => {
    const ticks = [];
    for (let i = 0; i <= 4; i++) {
      const val = maxVal - ((maxVal - minVal) / 4) * i;
      ticks.push({ val: parseFloat(val.toFixed(0)), y: padding.top + (chartHeight / 4) * i });
    }
    return ticks;
  }, [minVal, maxVal, chartHeight]);

  const xTicks = useMemo(() => {
    const targetHours = ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '24:00'];
    return targetHours.map(hour => {
      if (hour === '24:00') return { time: hour, x: padding.left + chartWidth };
      const [h] = hour.split(':').map(Number);
      return { time: hour, x: padding.left + (h * 60 / totalMinutes) * chartWidth };
    });
  }, [chartWidth]);

  const renderLine = (path: string, color: string, label: string, pts: { v: number }[]) => {
    const nonZero = pts.filter(p => p.v > 0);
    if (nonZero.length === 0) return null;
    return (
      <path d={path} fill="none" stroke={color} strokeWidth={1.8}
            strokeLinecap="round" strokeLinejoin="round" opacity={0.85} />
    );
  };

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="w-full">
      <defs>
        <linearGradient id="ecpmGradient" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%"  stopColor={COLORS.total} stopOpacity="0.25" />
          <stop offset="100%" stopColor={COLORS.total} stopOpacity="0" />
        </linearGradient>
      </defs>

      {yTicks.map(tick => (
        <React.Fragment key={tick.val}>
          <line x1={padding.left} y1={tick.y} x2={width - padding.right} y2={tick.y} stroke="#F3F4F6" strokeDasharray="3 3" />
          <text x={padding.left - 10} y={tick.y + 4} textAnchor="end" className="text-[10px] fill-gray-400">{tick.val}</text>
        </React.Fragment>
      ))}
      {xTicks.map(tick => (
        <text key={tick.time} x={tick.x} y={height - 10} textAnchor="middle" className="text-[10px] fill-gray-400">{tick.time}</text>
      ))}

      {/* 全量填充区 */}
      {data.length > 0 && <path d={totalAreaPath} fill="url(#ecpmGradient)" />}

      {/* 三条线 */}
      {renderLine(baiduPath, COLORS.baidu, '百度',   baiduPts)}
      {renderLine(csjPath,   COLORS.csj,   'csj',    csjPts)}
      {renderLine(totalPath, COLORS.total, '全量',   totalPts)}

      {/* 全量数据点 */}
      {totalPts.map((p, i) => (
        <circle key={`t-${i}`} cx={p.x} cy={p.y} r={2} fill={COLORS.total} className="opacity-60" />
      ))}
    </svg>
  );
};

const ECPMChangeRecord: React.FC<ECPMChangeRecordProps> = ({ onBack }) => {
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const today = new Date();
    return `${today.getFullYear()}-${(today.getMonth() + 1).toString().padStart(2, '0')}-${today.getDate().toString().padStart(2, '0')}`;
  });
  const [records, setRecords] = useState<ECPMRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [exportStartDate, setExportStartDate] = useState('');
  const [exportEndDate, setExportEndDate] = useState('');
  const [exportLoading, setExportLoading] = useState(false);

  const fetchECPMRecords = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await request<any>(`/admin/ecpm-records?date=${selectedDate}`, {
        method: 'GET'
      }).catch((err) => {
        console.error('ECPM request failed:', err);
        return null;
      });
      if (response) {
        const list = response.data?.records || response.records || [];
        setRecords(list);
        // [DEBUG] 检查 backend 实际返回字段
        if (list.length > 0) {
          console.log('[ECPM] first record keys:', Object.keys(list[0]));
          console.log('[ECPM] first record:', list[0]);
        }
      } else {
        setRecords([]);
      }
    } catch (error) {
      console.error('Error fetching ECPM records:', error);
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchECPMRecords();
    const interval = setInterval(() => fetchECPMRecords(true), 60000);
    return () => clearInterval(interval);
  }, [selectedDate]);

  const handleDateChange = (date: string) => {
    setSelectedDate(date);
    setShowDatePicker(false);
  };

  const handleExport = async () => {
    if (!exportStartDate || !exportEndDate) { alert('请选择导出时间范围'); return; }
    if (exportStartDate > exportEndDate) { alert('开始日期不能大于结束日期'); return; }
    setExportLoading(true);
    try {
      const startDate = new Date(exportStartDate);
      const endDate = new Date(exportEndDate);
      const allRecords: ECPMRecord[] = [];
      while (startDate <= endDate) {
        const dateStr = `${startDate.getFullYear()}-${(startDate.getMonth() + 1).toString().padStart(2, '0')}-${startDate.getDate().toString().padStart(2, '0')}`;
        const response = await request<any>(`/admin/ecpm-records?date=${dateStr}`, { method: 'GET' }).catch(() => null);
        if (response) {
          const dayRecords = response.data?.records || response.records || [];
          dayRecords.forEach((r: ECPMRecord) => allRecords.push({ ...r, date: dateStr }));
        }
        startDate.setDate(startDate.getDate() + 1);
      }
      const headers = ['日期', '开始时间', '结束时间', '全量平均ECPM', '全量条数', 'csj平均ECPM', 'csj条数', '百度平均ECPM', '百度条数'];
      const rows = allRecords.map(r => [
        r.date || exportStartDate,
        r.startTime,
        r.endTime === '00:00' && r.startTime !== '00:00' ? '24:00' : r.endTime,
        r.averageECPM,
        r.count || 0,
        r.csjAverageECPM ?? '',
        r.csjCount ?? '',
        r.baiduAverageECPM ?? '',
        r.baiduCount ?? '',
      ]);
      const csv = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
      const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `ECPM记录_${exportStartDate}_${exportEndDate}.csv`;
      link.click();
    } catch (error) {
      console.error('Export failed:', error);
      alert('导出失败，请重试');
    } finally {
      setExportLoading(false);
      setShowExportDialog(false);
      setExportStartDate('');
      setExportEndDate('');
    }
  };

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}-${now.getDate().toString().padStart(2, '0')}`;
  const isToday = selectedDate === todayStr;

  const filteredRecords = isToday
    ? records.filter(r => {
        const [hour, minute] = r.startTime.split(':').map(Number);
        if (hour < now.getHours()) return true;
        if (hour === now.getHours() && minute <= now.getMinutes()) return true;
        return false;
      })
    : records;

  // 过滤掉全量 ECPM 为 0 的桶（还没有数据）
  const validRecords = filteredRecords.filter(r => r.averageECPM > 0 || (r.csjCount ?? 0) + (r.baiduCount ?? 0) > 0);

  // 聚合统计（按记录数加权平均）
  const aggregate = (items: { ecpm: number; count: number }[]) => {
    const totalCount = items.reduce((s, it) => s + it.count, 0);
    if (totalCount === 0) return { avg: 0, count: 0, max: 0, min: 0 };
    const weightedSum = items.reduce((s, it) => s + it.ecpm * it.count, 0);
    const avg = +(weightedSum / totalCount).toFixed(2);
    const vals = items.map(it => it.ecpm).filter(v => v > 0);
    return { avg, count: totalCount, max: vals.length ? Math.max(...vals) : 0, min: vals.length ? Math.min(...vals) : 0 };
  };

  const totalAgg = aggregate(validRecords.map(r => ({ ecpm: r.averageECPM, count: r.count || 0 })));
  const csjAgg   = aggregate(validRecords.map(r => ({ ecpm: r.csjAverageECPM ?? 0, count: r.csjCount ?? 0 })));
  const baiduAgg = aggregate(validRecords.map(r => ({ ecpm: r.baiduAverageECPM ?? 0, count: r.baiduCount ?? 0 })));

  const chartData = filteredRecords.map(r => ({
    time: r.startTime,
    total: r.averageECPM,
    csj:   r.csjAverageECPM ?? 0,
    baidu: r.baiduAverageECPM ?? 0,
  }));

  const ECPM_STATS = [
    { label: '全量', color: COLORS.total, data: totalAgg },
    { label: 'csj',  color: COLORS.csj,   data: csjAgg },
    { label: '百度', color: COLORS.baidu,  data: baiduAgg },
  ];

  return (
    <div className="min-h-screen bg-[#F9FAFB] animate-in fade-in duration-300">
      <header className="sticky top-0 bg-white z-40 px-4 py-4 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900 flex items-center">
            <TrendingUp className="text-[#1E40AF] mr-2" size={24} />
            ECPM变化记录
          </h1>
          <button onClick={onBack} className="px-3 py-1.5 bg-gray-50 text-gray-600 text-sm font-bold rounded-xl flex items-center space-x-1">
            <ChevronLeft size={16} />
            <span>返回</span>
          </button>
        </div>
      </header>

      <div className="p-4 space-y-4">
        {/* 日期选择 */}
        <div className="flex items-center justify-between bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
              <Calendar size={20} className="text-blue-500" />
            </div>
            <div>
              <p className="text-xs text-gray-400">选择日期</p>
              <p className="text-sm font-bold text-gray-900">{selectedDate}</p>
            </div>
          </div>
          <div className="relative">
            <button onClick={() => setShowDatePicker(!showDatePicker)}
                    className="px-4 py-2 bg-[#1E40AF] text-white text-sm font-bold rounded-xl flex items-center space-x-2">
              <Calendar size={16} /><span>选择日期</span>
            </button>

            {showDatePicker && (
              <div className="absolute top-full right-0 mt-2 bg-white rounded-xl shadow-lg border border-gray-100 p-3 z-50 w-64">
                <div className="flex items-center justify-between mb-3">
                  <button onClick={() => {
                    const d = new Date(selectedDate); d.setMonth(d.getMonth() - 1);
                    setSelectedDate(d.toISOString().split('T')[0]);
                  }} className="text-gray-400 hover:text-gray-600">&lt;</button>
                  <span className="text-sm font-bold text-gray-900">
                    {new Date(selectedDate).toLocaleDateString('zh-CN', { year: 'numeric', month: 'long' })}
                  </span>
                  <button onClick={() => {
                    const d = new Date(selectedDate); d.setMonth(d.getMonth() + 1);
                    setSelectedDate(d.toISOString().split('T')[0]);
                  }} className="text-gray-400 hover:text-gray-600">&gt;</button>
                </div>
                <div className="grid grid-cols-7 gap-1 text-center mb-2">
                  {['日','一','二','三','四','五','六'].map(day => (
                    <span key={day} className="text-xs text-gray-400">{day}</span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {(() => {
                    const d = new Date(selectedDate);
                    const year = d.getFullYear();
                    const month = d.getMonth();
                    const firstDay = new Date(year, month, 1);
                    const lastDay = new Date(year, month + 1, 0);
                    const days: number[] = [];
                    for (let i = 0; i < firstDay.getDay(); i++) days.push(0);
                    for (let i = 1; i <= lastDay.getDate(); i++) days.push(i);
                    return days.map((day, index) => {
                      if (day === 0) return <div key={index} className="h-8" />;
                      const dateStr = `${year}-${(month + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
                      const isSelected = dateStr === selectedDate;
                      const isToday = day === new Date().getDate() && month === new Date().getMonth() && year === new Date().getFullYear();
                      return (
                        <button key={index} onClick={() => handleDateChange(dateStr)}
                                className={`h-8 rounded-lg text-sm font-medium transition-all ${
                                  isSelected ? 'bg-[#1E40AF] text-white'
                                    : isToday ? 'text-[#1E40AF] font-bold'
                                    : 'text-gray-600 hover:bg-gray-100'
                                }`}>{day}</button>
                      );
                    });
                  })()}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 渠道拆分统计 */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <h2 className="text-sm font-bold text-gray-900 mb-3">当日汇总</h2>
          <div className="grid gap-3 grid-cols-3">
            {ECPM_STATS.map(s => (
              <div key={s.label} className="rounded-xl border border-gray-100 p-3"
                   style={{ borderLeftWidth: 3, borderLeftColor: s.color }}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold" style={{ color: s.color }}>{s.label}</span>
                  <span className="text-[10px] text-gray-400">{s.data.count.toLocaleString()} 条</span>
                </div>
                <div className="mt-1">
                  <div className={`text-lg font-bold ${ecpmColor(s.data.avg)}`}>{s.data.avg.toFixed(2)}</div>
                  <div className="text-[10px] text-gray-400 mt-0.5">
                    高 <span className={`font-bold ${ecpmColor(s.data.max)}`}>{s.data.max.toFixed(1)}</span>
                    <span className="mx-0.5">·</span>
                    低 <span className={`font-bold ${ecpmColor(s.data.min)}`}>{s.data.min.toFixed(1)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 趋势图 */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-gray-900">ECPM趋势图</h2>
            <button onClick={() => fetchECPMRecords()} disabled={loading}
                    className="px-3 py-1.5 bg-gray-50 text-gray-600 text-sm font-bold rounded-xl flex items-center space-x-1">
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              <span>{loading ? '刷新中' : '刷新'}</span>
            </button>
          </div>

          {/* Legend */}
          <div className="flex items-center justify-center gap-x-4 mb-2 text-[11px] font-bold">
            <span className="flex items-center gap-1"><span className="w-3 h-0.5 inline-block rounded" style={{ background: COLORS.total }} />全量</span>
            <span className="flex items-center gap-1"><span className="w-3 h-0.5 inline-block rounded" style={{ background: COLORS.csj }} />csj</span>
            <span className="flex items-center gap-1"><span className="w-3 h-0.5 inline-block rounded" style={{ background: COLORS.baidu }} />百度</span>
          </div>

          <div className="h-56">
            <LineChartSimple data={chartData} />
          </div>
        </div>

        {/* 详细记录 */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">详细记录</h2>
            <button onClick={() => setShowExportDialog(true)}
                    className="px-3 py-1.5 bg-blue-50 text-blue-600 text-sm font-bold rounded-xl flex items-center space-x-1">
              <Download size={16} /><span>导出</span>
            </button>
          </div>

          {loading ? (
            <div className="text-center py-10 text-gray-400">加载中...</div>
          ) : records.length === 0 ? (
            <div className="text-center py-10 text-gray-400">
              <TrendingUp size={40} className="mx-auto mb-2 opacity-20" />
              <p className="text-sm">暂无数据</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[30rem] overflow-y-auto">
              {[...filteredRecords].reverse().map((record, index) => {
                const csjCount = record.csjCount ?? 0;
                const baiduCount = record.baiduCount ?? 0;
                const totalCount = record.count || (csjCount + baiduCount);
                const hasAny = totalCount > 0;
                return (
                  <div key={record.id} className="p-3 bg-gray-50 rounded-xl">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center space-x-3">
                        <span className="text-xs text-gray-400 w-8">{index + 1}</span>
                        <span className="text-sm font-medium text-gray-900">
                          {record.startTime} ~ {(record.endTime === '00:00' && record.startTime !== '00:00') ? '24:00' : record.endTime}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className={`text-sm font-bold ${ecpmColor(record.averageECPM)}`}>
                          {record.averageECPM.toFixed(2)}
                        </span>
                        <span className="text-xs font-bold text-blue-600">({totalCount}条)</span>
                      </div>
                    </div>
                    {hasAny && (
                      <div className="flex items-center gap-3 pl-10 text-[11px]">
                        <span className="flex items-center gap-1 text-gray-500">
                          <span className="w-1.5 h-1.5 rounded-full" style={{ background: COLORS.csj }} />
                          csj <span className={`font-bold ${ecpmColor(record.csjAverageECPM ?? 0)}`}>{(record.csjAverageECPM ?? 0).toFixed(2)}</span>
                          <span className="text-gray-300">·</span>
                          <span className="text-gray-400">{csjCount}</span>
                        </span>
                        <span className="flex items-center gap-1 text-gray-500">
                          <span className="w-1.5 h-1.5 rounded-full" style={{ background: COLORS.baidu }} />
                          百度 <span className={`font-bold ${ecpmColor(record.baiduAverageECPM ?? 0)}`}>{(record.baiduAverageECPM ?? 0).toFixed(2)}</span>
                          <span className="text-gray-300">·</span>
                          <span className="text-gray-400">{baiduCount}</span>
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 导出对话框 */}
      {showExportDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-xl">
            <div className="flex items-center justify-between p-4 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900">导出ECPM记录</h3>
              <button onClick={() => setShowExportDialog(false)} className="p-2 hover:bg-gray-100 rounded-lg">
                <X size={20} className="text-gray-400" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">开始日期</label>
                <input type="date" value={exportStartDate}
                       onChange={(e) => setExportStartDate(e.target.value)}
                       className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">结束日期</label>
                <input type="date" value={exportEndDate}
                       onChange={(e) => setExportEndDate(e.target.value)}
                       className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div className="flex space-x-3 p-4 border-t border-gray-100">
              <button onClick={() => setShowExportDialog(false)}
                      className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 font-bold rounded-xl">取消</button>
              <button onClick={handleExport} disabled={exportLoading}
                      className="flex-1 px-4 py-2 bg-blue-600 text-white font-bold rounded-xl disabled:opacity-50">
                {exportLoading ? '导出中...' : '导出'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ECPMChangeRecord;
