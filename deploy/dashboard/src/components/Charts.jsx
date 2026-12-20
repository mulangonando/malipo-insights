import {
  ResponsiveContainer,
  BarChart,
  Bar,
  ComposedChart,
  Scatter,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
} from 'recharts';
import { CHART, INK } from '../theme.js';

const axis = { fontSize: 11, fill: INK.textSecondary };
const tooltipStyle = {
  fontSize: 12,
  borderRadius: 8,
  border: `1px solid ${INK.border}`,
};

export default function Charts({ data }) {
  const { spend, bands, trend, merchants } = data;

  return (
    <div className="charts">
      {/* 1 — magnitude: sequential single hue, no legend (title names it) */}
      <div className="card">
        <h3>Spend by cluster</h3>
        <p className="sub">Total unit price of line items in each cluster (KES)</p>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={spend} margin={{ top: 8, right: 12, bottom: 4, left: 4 }}>
            <CartesianGrid vertical={false} stroke={INK.grid} />
            <XAxis dataKey="cluster" tick={axis} tickLine={false} axisLine={{ stroke: INK.baseline }} />
            <YAxis tick={axis} tickLine={false} axisLine={false} width={44} />
            <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(37,125,224,0.06)' }} />
            <Bar dataKey="total" fill={CHART.primary} radius={[4, 4, 0, 0]} maxBarSize={64}>
              {spend.map((_, i) => (
                <Cell key={i} fill={CHART.primary} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* 2 — range per item: floating band (min→max) + the item's own price marker */}
      <div className="card">
        <h3>Price band per item</h3>
        <p className="sub">Each item's price (dot) against its cluster's min–max range</p>
        <ResponsiveContainer width="100%" height={220}>
          <ComposedChart
            layout="vertical"
            data={bands}
            margin={{ top: 8, right: 16, bottom: 4, left: 8 }}
          >
            <CartesianGrid horizontal={false} stroke={INK.grid} />
            <XAxis type="number" tick={axis} tickLine={false} axisLine={{ stroke: INK.baseline }} />
            <YAxis
              type="category"
              dataKey="item"
              tick={axis}
              tickLine={false}
              axisLine={false}
              width={120}
            />
            <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(37,125,224,0.06)' }} />
            <Legend wrapperStyle={{ fontSize: 11, color: INK.textSecondary }} />
            {/* invisible offset to float the band from its min */}
            <Bar dataKey="offset" stackId="band" fill="transparent" legendType="none" />
            <Bar
              dataKey="span"
              stackId="band"
              name="Cluster min–max"
              fill={CHART.primaryLight}
              radius={4}
              maxBarSize={18}
            />
            <Scatter dataKey="price" name="Item price" fill={CHART.accent} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* 3 — trend over time: single-series line */}
      <div className="card">
        <h3>Spend trend</h3>
        <p className="sub">Total unit price per checkout day (KES)</p>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={trend} margin={{ top: 8, right: 12, bottom: 4, left: 4 }}>
            <CartesianGrid vertical={false} stroke={INK.grid} />
            <XAxis dataKey="date" tick={axis} tickLine={false} axisLine={{ stroke: INK.baseline }} />
            <YAxis tick={axis} tickLine={false} axisLine={false} width={44} />
            <Tooltip contentStyle={tooltipStyle} />
            <Line
              type="monotone"
              dataKey="total"
              stroke={CHART.primary}
              strokeWidth={2}
              dot={{ r: 3, fill: CHART.primary }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      {/* 4 — avg price by merchant (Phase 2): magnitude, sequential single hue */}
      {merchants && merchants.length > 0 && (
        <div className="card">
          <h3>Avg price by merchant</h3>
          <p className="sub">Average line-item unit price per merchant (KES)</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart
              layout="vertical"
              data={merchants}
              margin={{ top: 8, right: 16, bottom: 4, left: 8 }}
            >
              <CartesianGrid horizontal={false} stroke={INK.grid} />
              <XAxis type="number" tick={axis} tickLine={false} axisLine={{ stroke: INK.baseline }} />
              <YAxis
                type="category"
                dataKey="merchant"
                tick={axis}
                tickLine={false}
                axisLine={false}
                width={130}
              />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(37,125,224,0.06)' }} />
              <Bar dataKey="avg" fill={CHART.primary} radius={[0, 4, 4, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
