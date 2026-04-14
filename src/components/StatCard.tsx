import { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number;
  trend?: string;
  colorClass?: string;
}

const StatCard = ({ icon: Icon, label, value, trend, colorClass = "bg-primary" }: StatCardProps) => (
  <Card className="shadow-card hover:shadow-elevated transition-shadow">
    <CardContent className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground font-medium">{label}</p>
          <p className="text-2xl font-heading font-bold mt-1">{value}</p>
          {trend && <p className="text-xs text-sport-green mt-1 font-medium">{trend}</p>}
        </div>
        <div className={`${colorClass} rounded-xl p-2.5`}>
          <Icon className="h-5 w-5 text-primary-foreground" />
        </div>
      </div>
    </CardContent>
  </Card>
);

export default StatCard;
