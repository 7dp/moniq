import notifee, {
  AlarmType,
  AndroidDefaults,
  AndroidImportance,
  AuthorizationStatus,
  RepeatFrequency,
  TimestampTrigger,
  TriggerType,
} from "react-native-notify-kit";
import dayjs from "dayjs";
import { Platform, ToastAndroid } from "react-native";

import "dayjs/locale/id";
dayjs.locale("id");

const CHANNEL_ID = "expenses";
const MORNING_ID = "expense-morning-reminder";
const EVENING_ID = "expense-evening-reminder";

const reminders = [
  {
    id: MORNING_ID,
    hour: 9,
    title: "Jangan lupa catat pengeluaranmu hari ini",
    body: "Selamat pagi! Catat pengeluaranmu agar keuangan tetap terkontrol.",
  },
  {
    id: EVENING_ID,
    hour: 21,
    title: "Jangan lupa catat pengeluaranmu hari ini",
    body: "Sebelum istirahat, yuk cek pengeluaran hari ini.",
  },
] as const;

function showAndroidToast(message: string) {
  if (Platform.OS === "android") {
    ToastAndroid.show(message, ToastAndroid.LONG);
  }
}

function hasNotificationPermission(status: AuthorizationStatus) {
  return (
    status === AuthorizationStatus.AUTHORIZED ||
    status === AuthorizationStatus.PROVISIONAL
  );
}

async function scheduleDaily(
  id: string,
  hour: number,
  title: string,
  body: string
) {
  const now = dayjs();
  // NotifyKit re-arms daily triggers against Android's device clock.
  let target = now.hour(hour).minute(0).second(0).millisecond(0);

  if (!target.isAfter(now)) target = target.add(1, "day");

  const trigger: TimestampTrigger = {
    type: TriggerType.TIMESTAMP,
    timestamp: target.valueOf(),
    repeatFrequency: RepeatFrequency.DAILY,
    alarmManager: {
      type: AlarmType.SET_EXACT_AND_ALLOW_WHILE_IDLE,
    },
  };

  await notifee.createTriggerNotification(
    {
      id,
      title,
      body,
      android: {
        channelId: CHANNEL_ID,
        defaults: [AndroidDefaults.ALL],
        pressAction: { id: "default", launchActivity: "default" },
        timestamp: target.valueOf(),
        showTimestamp: true,
      },
    },
    trigger
  );
}

async function scheduleAllDailyNotifications() {
  const scheduledIds = await notifee.getTriggerNotificationIds();
  const reminderIds = new Set<string>(reminders.map(({ id }) => id));

  await Promise.all(
    scheduledIds
      .filter((id) => reminderIds.has(id))
      .map((id) => notifee.cancelTriggerNotification(id))
  );

  await Promise.all(
    reminders.map(({ id, hour, title, body }) =>
      scheduleDaily(id, hour, title, body)
    )
  );
}

export async function initNotification() {
  let settings = await notifee.getNotificationSettings();

  if (settings.authorizationStatus === AuthorizationStatus.NOT_DETERMINED) {
    settings = await notifee.requestPermission();
  }

  if (!hasNotificationPermission(settings.authorizationStatus)) {
    showAndroidToast("Aktifkan izin notifikasi agar reminder harian dapat ditampilkan.");
    return;
  }

  if (Platform.OS === "android") {
    await notifee.createChannel({
      id: CHANNEL_ID,
      name: "Pengingat pengeluaran",
      importance: AndroidImportance.HIGH,
    });

    if (await notifee.isChannelBlocked(CHANNEL_ID)) {
      showAndroidToast(
        "Aktifkan channel Pengingat pengeluaran agar reminder dapat ditampilkan."
      );
      return;
    }
  }

  await scheduleAllDailyNotifications();
}
