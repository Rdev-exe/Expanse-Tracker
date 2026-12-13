import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Transaction } from '@/hooks/useTransactions';
import { parseISO } from 'date-fns';

interface ExpenseChartsProps {
  transactions: Transaction[];
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-popover border border-border rounded-lg p-3 shadow-card">
      <p className="text-xs text-muted-foreground mb-1">{label}</p>
      {payload.map((entry: any) => (
        <p key={entry.name} className="text-sm font-medium" style={{ color: entry.color }}>
          {entry.name}: ₹{Number(entry.value).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
        </p>
      ))}
    </div>
  );
};

const ExpenseCharts = ({ transactions }: ExpenseChartsProps) => {
  // Monthly data for line & bar
  const monthlyData = MONTHS.map((month, i) => {
    const monthTxs = transactions.filter(t => {
      const d = parseISO(t.date);
      return d.getMonth() === i;
    });
    return {
      month,
      income: monthTxs.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0),
      expense: monthTxs.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0),
    };
  });


  return (
    <Card className="gradient-card border-border/50 shadow-card">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-heading text-foreground">Analytics</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="line" className="w-full">
          <TabsList className="bg-secondary/50 mb-4">
            <TabsTrigger value="line" className="text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Line</TabsTrigger>
            <TabsTrigger value="bar" className="text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Bar</TabsTrigger>
          </TabsList>

          <TabsContent value="line" className="mt-0">
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 14%, 18%)" />
                <XAxis dataKey="month" tick={{ fill: 'hsl(220, 10%, 50%)', fontSize: 11 }} axisLine={false} />
                <YAxis tick={{ fill: 'hsl(220, 10%, 50%)', fontSize: 11 }} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Line type="monotone" dataKey="income" stroke="hsl(142, 71%, 45%)" strokeWidth={2} dot={{ r: 3 }} name="Income" />
                <Line type="monotone" dataKey="expense" stroke="hsl(0, 72%, 51%)" strokeWidth={2} dot={{ r: 3 }} name="Expense" />
              </LineChart>
            </ResponsiveContainer>
          </TabsContent>

          <TabsContent value="bar" className="mt-0">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 14%, 18%)" />
                <XAxis dataKey="month" tick={{ fill: 'hsl(220, 10%, 50%)', fontSize: 11 }} axisLine={false} />
                <YAxis tick={{ fill: 'hsl(220, 10%, 50%)', fontSize: 11 }} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Bar dataKey="income" fill="hsl(142, 71%, 45%)" radius={[4, 4, 0, 0]} name="Income" />
                <Bar dataKey="expense" fill="hsl(0, 72%, 51%)" radius={[4, 4, 0, 0]} name="Expense" />
              </BarChart>
            </ResponsiveContainer>
          </TabsContent>

        </Tabs>
      </CardContent>
    </Card>
  );
};

export default ExpenseCharts;
