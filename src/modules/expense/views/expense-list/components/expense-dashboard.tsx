import { commonStyles, spacing, typography, windowWidth } from "@/core/theme";
import { Feather } from "@expo/vector-icons";
import dayjs from "dayjs";
import { LinearGradient } from "expo-linear-gradient";
import { useMemo } from "react";
import { Text, TouchableOpacity, View, type TextStyle } from "react-native";
import SquircleView from "react-native-fast-squircle";
import {
  BarChart,
  yAxisSides,
  type barDataItem,
} from "react-native-gifted-charts";
import { useUnistyles } from "react-native-unistyles";
import type {
  ExpenseChartPoint,
  ExpenseDashboardStats,
  ExpenseDateRange,
} from "../../../domain";
import type { ExpenseMonthNavigation } from "../hooks";
import { getFormatShortID, getFormattedAmount } from "../../../utils";
import { styles } from "../expense-list.styles";

const GRADIENT_START = { x: 0, y: 0 };
const GRADIENT_END = { x: 1, y: 1 };

export type ExpenseDashboardModel = {
  stats: ExpenseDashboardStats;
  chartPoints: ExpenseChartPoint[];
  dateRange: ExpenseDateRange;
  navigation: ExpenseMonthNavigation;
};

export function ExpenseDashboard({
  dashboard,
}: {
  dashboard: ExpenseDashboardModel;
}) {
  const { theme } = useUnistyles();
  const { stats, chartPoints, dateRange, navigation } = dashboard;
  const isCurrentMonth = navigation.isCurrentMonth();
  const monthTitle = navigation.getMonthTitle().toLocaleLowerCase();
  const activeMonthShortLabel = dayjs(dateRange.start)
    .format("MMM")
    .toLowerCase();
  const previousMonthLabel = dayjs(dateRange.start)
    .subtract(1, "month")
    .format("MMM")
    .toLocaleLowerCase();
  const nextMonthLabel = dayjs(dateRange.start)
    .add(1, "month")
    .format("MMM")
    .toLocaleLowerCase();
  const shouldShowWeekNumber = navigation.shouldShowWeekNumber();
  const activeMonthRelativeLabel = shouldShowWeekNumber
    ? ""
    : dayjs(dateRange.start).fromNow();
  const currentMonthButtonLabel = dayjs().format("MMM").toLocaleLowerCase();
  const weekOfMonth = navigation.getWeekOfMonth();
  const dayOfMonth = navigation.getDayOfMonth();
  const chartData = useMemo(() => {
    const currentWeekLabelStyle: TextStyle[] = [
      typography.heading5,
      typography.semibold,
      {
        color: theme.colors.accents.storm,
        textDecorationLine: "underline",
      },
    ];

    return chartPoints.map<barDataItem>((point) => ({
      label: point.label,
      value: point.value,
      labelTextStyle: point.isCurrentWeek ? currentWeekLabelStyle : undefined,
    }));
  }, [chartPoints, theme.colors.accents.storm]);
  // Gifted Charts animates bar heights only on mount, so remount only when chart values change.
  const chartKey = `${dateRange.start}:${dateRange.end}:${chartData
    .map((item) => `${item.label}:${item.value}`)
    .join("|")}`;
  const isFebruary = dayjs(dateRange.start).isSame(
    dayjs().set("month", 1),
    "month",
  );

  function renderChartTooltip(item: { label: string; value: number }) {
    const startDate = parseInt(item.label.split("-")[0]);
    const endDate = parseInt(
      item.label.split("-").at(-1) ?? startDate.toString(),
    );
    const avgSpendPerDay = item.value / (endDate - startDate + 1);

    return (
      <SquircleView cornerSmoothing={1} style={styles.chartTooltip}>
        <Text style={[typography.heading5, typography.light]}>
          {getFormattedAmount(item.value)} total
        </Text>
        <Text style={[typography.heading5, { color: theme.colors.dimmed }]}>
          rata-rata {getFormatShortID(avgSpendPerDay)}/hari
        </Text>
      </SquircleView>
    );
  }

  function renderListHeader() {
    return (
      <View style={commonStyles.gap}>
        <View style={styles.containerStats}>
          {/* Today spent */}
          {isCurrentMonth && (
            <LinearGradient
              colors={theme.gradients.statCard}
              start={GRADIENT_START}
              end={GRADIENT_END}
              style={styles.cardMonthStats}
            >
              <Text style={[typography.heading5, typography.lowEmphasize]}>
                HARI INI
              </Text>
              <Text style={typography.heading3}>
                {getFormatShortID(stats.todayAmount)}
              </Text>
            </LinearGradient>
          )}

          {/* Month spent */}
          <LinearGradient
            colors={theme.gradients.statCard}
            start={GRADIENT_START}
            end={GRADIENT_END}
            style={styles.cardMonthStats}
          >
            <Text
              style={[
                typography.heading5,
                typography.lowEmphasize,
                typography.uppercase,
              ]}
            >
              BULAN {activeMonthShortLabel}
            </Text>
            <Text style={typography.heading3}>
              {getFormatShortID(stats.monthAmount)}
            </Text>
          </LinearGradient>

          {/* Avg month spent */}
          <LinearGradient
            colors={theme.gradients.statCard}
            start={GRADIENT_START}
            end={GRADIENT_END}
            style={styles.cardMonthStats}
          >
            <Text style={[typography.heading5, typography.lowEmphasize]}>
              RATA-RATA
            </Text>
            <Text style={typography.heading3}>
              Rp{getFormatShortID(stats.avgDailyAmount)}
            </Text>
          </LinearGradient>
        </View>

        <SquircleView style={styles.containerInfo}>
          <LinearGradient
            colors={theme.gradients.chartPanel}
            start={GRADIENT_START}
            end={GRADIENT_END}
            style={styles.containerInfoGradient}
          >
            <View style={styles.containerMonthHeader}>
              <View style={styles.containerMonthTitle}>
                <Text style={[typography.heading4, typography.bold]}>
                  {monthTitle}
                </Text>
                <Text style={[typography.heading5, typography.description]}>
                  {shouldShowWeekNumber ? (
                    <Text style={[typography.heading5, typography.description]}>
                      {"minggu ke "}
                      <Text
                        style={[
                          typography.heading5,
                          typography.description,
                          typography.semibold,
                        ]}
                      >
                        {weekOfMonth}
                      </Text>
                      {", hari ke "}
                      <Text
                        style={[
                          typography.heading5,
                          typography.description,
                          typography.semibold,
                        ]}
                      >
                        {dayOfMonth}
                      </Text>
                    </Text>
                  ) : (
                    activeMonthRelativeLabel
                  )}
                </Text>
              </View>

              {!isCurrentMonth && (
                <TouchableOpacity
                  onPress={navigation.backToCurrentMonth}
                  style={styles.buttonCurrentMonth}
                  hitSlop={15}
                >
                  <Text style={styles.buttonCurrentMonthText}>
                    balik ke {currentMonthButtonLabel}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.chartRootContainer}>
              <SquircleView style={styles.chartContainer}>
                <BarChart
                  key={chartKey}
                  data={chartData}
                  adjustToWidth={isFebruary}
                  animationDuration={300}
                  barStyle={styles.bar}
                  endSpacing={isFebruary ? 22.6 : 10}
                  initialSpacing={spacing.m}
                  formatYLabel={(label) => getFormatShortID(parseInt(label))}
                  frontColor={theme.colors.activeTint}
                  gradientColor={theme.colors.accents.storm}
                  height={130}
                  barWidth={isFebruary ? undefined : 38}
                  spacing={isFebruary ? undefined : 15}
                  barBorderTopLeftRadius={10}
                  barBorderTopRightRadius={10}
                  isAnimated
                  leftShiftForLastIndexTooltip={75}
                  noOfSections={4}
                  parentWidth={windowWidth - 70}
                  renderTooltip={renderChartTooltip}
                  rulesColor={theme.colors.dimmed}
                  rulesType="solid"
                  showGradient
                  trimYAxisAtTop
                  xAxisColor={theme.colors.dimmed}
                  xAxisLabelTextStyle={styles.xAxisText}
                  xAxisTextNumberOfLines={1}
                  yAxisColor={"transparent"}
                  yAxisExtraHeight={56}
                  yAxisLabelSuffix={
                    stats.monthAmount > 0 ? undefined : "k"
                  }
                  yAxisSide={yAxisSides.RIGHT}
                  yAxisTextNumberOfLines={1}
                  yAxisTextStyle={styles.yAxisText}
                />
              </SquircleView>

              <View style={[commonStyles.gap, commonStyles.rowCenterV]}>
                <TouchableOpacity
                  onPress={() => navigation.handleChangeMonth("prev")}
                  style={styles.buttonPrevNextMonth}
                  hitSlop={15}
                >
                  <Feather
                    name="chevron-left"
                    size={20}
                    color={theme.colors.typography}
                    style={styles.buttonPrevMonth}
                  />
                  <View style={[commonStyles.flex, commonStyles.itemsStart]}>
                    <Text
                      style={[
                        typography.heading5,
                        typography.semibold,
                        { includeFontPadding: false },
                      ]}
                    >
                      {previousMonthLabel}
                    </Text>
                  </View>
                </TouchableOpacity>

                <View style={[commonStyles.colCenter, commonStyles.flex]}>
                  <Text
                    numberOfLines={1}
                    style={[typography.heading5, typography.lowEmphasize]}
                  >
                    {monthTitle}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => navigation.handleChangeMonth("next")}
                  style={styles.buttonPrevNextMonth}
                  hitSlop={15}
                >
                  <View style={[commonStyles.flex, commonStyles.itemsEnd]}>
                    <Text
                      style={[
                        typography.heading5,
                        typography.semibold,
                        { includeFontPadding: false },
                      ]}
                    >
                      {nextMonthLabel}
                    </Text>
                  </View>
                  <Feather
                    name="chevron-right"
                    size={20}
                    color={theme.colors.typography}
                    style={styles.buttonNextMonth}
                  />
                </TouchableOpacity>
              </View>
            </View>
          </LinearGradient>
        </SquircleView>
      </View>
    );
  }

  return renderListHeader();
}
