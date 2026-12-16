import { commonStyles, spacing, typography, windowWidth } from "@/core/theme";
import { Feather } from "@expo/vector-icons";
import dayjs from "dayjs";
import { LinearGradient } from "expo-linear-gradient";
import { Text, TouchableOpacity, View } from "react-native";
import SquircleView from "react-native-fast-squircle";
import { BarChart, yAxisSides } from "react-native-gifted-charts";
import { useUnistyles } from "react-native-unistyles";
import { getFormatShortID, getFormattedAmount } from "../../../utils";
import { styles } from "../expense-list.styles";
import type { useExpenseListViewModel } from "../expense-list.view-model";

const GRADIENT_START = { x: 0, y: 0 };
const GRADIENT_END = { x: 1, y: 1 };

type ListViewModel = ReturnType<typeof useExpenseListViewModel>;
type DashboardModel = Pick<
  ListViewModel,
  | "dateRange"
  | "chartData"
  | "dashboardStats"
  | "totalSpending"
  | "isCurrentMonth"
  | "getMonthTitle"
  | "shouldShowWeekNumber"
  | "getWeekOfMonth"
  | "getDayOfMonth"
  | "backToCurrentMonth"
  | "handleChangeMonth"
>;

export function ExpenseDashboard({ vm }: { vm: DashboardModel }) {
  const { theme } = useUnistyles();
  const isCurrentMonth = vm.isCurrentMonth();
  const monthTitle = vm.getMonthTitle();
  const activeMonthShortLabel = dayjs(vm.dateRange.start)
    .format("MMM")
    .toLowerCase();
  const previousMonthLabel = dayjs(vm.dateRange.start)
    .subtract(1, "month")
    .format("MMM")
    .toLocaleUpperCase();
  const nextMonthLabel = dayjs(vm.dateRange.start)
    .add(1, "month")
    .format("MMM")
    .toLocaleUpperCase();
  const shouldShowWeekNumber = vm.shouldShowWeekNumber();
  const activeMonthRelativeLabel = shouldShowWeekNumber
    ? ""
    : dayjs(vm.dateRange.start).fromNow();
  const currentMonthButtonLabel = dayjs().format("MMM").toLocaleLowerCase();
  const weekOfMonth = vm.getWeekOfMonth();
  const dayOfMonth = vm.getDayOfMonth();
  // Gifted Charts animates bar heights only on mount, so remount only when chart values change.
  const chartKey = `${vm.dateRange.start}:${vm.dateRange.end}:${vm.chartData
    .map((item) => `${item.label}:${item.value}`)
    .join("|")}`;
  const isFebruary = dayjs(vm.dateRange.start).isSame(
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
          Avg. {getFormatShortID(avgSpendPerDay)}/hari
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
                EXP HARI INI
              </Text>
              <Text style={typography.heading3}>
                {getFormatShortID(vm.dashboardStats.todayAmount)}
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
              EXP {activeMonthShortLabel}
            </Text>
            <Text style={typography.heading3}>
              {getFormatShortID(vm.dashboardStats.monthAmount)}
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
              AVG/HARI
            </Text>
            <Text style={typography.heading3}>
              {getFormatShortID(vm.dashboardStats.avgDailyAmount)}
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
                <Text
                  style={[
                    typography.heading4,
                    typography.bold,
                    typography.uppercase,
                  ]}
                >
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
                  onPress={vm.backToCurrentMonth}
                  style={styles.buttonCurrentMonth}
                  hitSlop={15}
                >
                  <Text style={styles.buttonCurrentMonthText}>
                    back to {currentMonthButtonLabel}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.chartRootContainer}>
              <SquircleView style={styles.chartContainer}>
                <BarChart
                  key={chartKey}
                  data={vm.chartData}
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
                  yAxisLabelSuffix={vm.totalSpending > 0 ? undefined : "k"}
                  yAxisSide={yAxisSides.RIGHT}
                  yAxisTextNumberOfLines={1}
                  yAxisTextStyle={styles.yAxisText}
                />
              </SquircleView>

              <View style={[commonStyles.gap, commonStyles.rowCenterV]}>
                <TouchableOpacity
                  onPress={() => vm.handleChangeMonth("prev")}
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
                    {monthTitle.toLocaleUpperCase()}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => vm.handleChangeMonth("next")}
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
