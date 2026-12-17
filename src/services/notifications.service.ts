import { ESettingsServiceNames } from "../consts/settings_enum";
import { AppDataSource } from "../database/data-source";
import { Notifications } from "../entity/notifications.entity";
import { NotificationsAndroid } from "../entity/notificationsAndroid.entity";
import { NotificationsHarmony } from "../entity/notificationsHarmony.entity";
import { Settings } from "../entity/settings.entity";
import { EPlatform } from "../consts/platform_enum";

const notificationsRepository = AppDataSource.getRepository(Notifications);
const notificationsAndroidRepository = AppDataSource.getRepository(NotificationsAndroid);
const notificationsHarmonyRepository = AppDataSource.getRepository(NotificationsHarmony);

const getAllSettings = AppDataSource.getRepository(Settings);

interface INotificationsCreate extends Omit<Notifications, "id" | "createAt" | "isExecuted" | "user"> {}

export const createNotification = async ({ request, platform }: { request: INotificationsCreate; platform: string | undefined }) => {
  const { body, key, title, token, propertyId, userId } = request;

  const actualRepository = platform === "harmony" ? notificationsHarmonyRepository : notificationsAndroidRepository;

  const presentNofitication = await actualRepository.find({
    where: {
      key,
      isExecuted: false,
    },
  });

  if (presentNofitication?.length) {
    return { success: false };
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0); // Обнуляем часы, минуты, секунды, миллисекунды

  const newNotification = actualRepository.create({
    body,
    key,
    title,
    userId,
    propertyId,
    token,
    isExecuted: false,
    createAt: today.toString(),
  });
  await actualRepository.save(newNotification);
  return { success: true };
};

export const getActualNotifications = async (platform: EPlatform) => {
  // TODO сначала получаем значение тогла нотификейшн труе

  const actualRepository = platform === EPlatform.HARMONY ? notificationsHarmonyRepository : notificationsAndroidRepository;

  const actualNotifications = await actualRepository.find({
    where: { isExecuted: false },
  });

  const permittedNotificationsUsers = await getAllSettings.find({
    where: { notificationService: false },
  });

  const userIds = permittedNotificationsUsers.map((user) => user.id);

  const filteredNofiticationsToSend = actualNotifications.filter((notification) => !userIds?.includes(notification.userId));

  return filteredNofiticationsToSend;
};

export const setSuccessExecutedFlag = async (id: number) => {
  const targetNotification = await notificationsRepository.findOneBy({ id });
  if (!targetNotification) {
    return;
  }
  targetNotification.isExecuted = true;

  await notificationsRepository.save(targetNotification);
};

export const setErrorExecutedFlag = async (id: number) => {
  const targetNotification = await notificationsRepository.findOneBy({ id });
  if (!targetNotification) {
    return;
  }
  targetNotification.isExecuted = true;
  targetNotification.isError = true;

  await notificationsRepository.save(targetNotification);
};
