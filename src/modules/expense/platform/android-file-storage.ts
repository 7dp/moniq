import { Directory } from "expo-file-system";

export async function saveToAndroidFolder(
  name: string,
  mimeType: string,
  content: string,
  pickDirectory: () => Promise<Pick<Directory, "createFile">> = () =>
    Directory.pickDirectoryAsync(),
): Promise<string | null> {
  let directory: Pick<Directory, "createFile">;
  try {
    directory = await pickDirectory();
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes("cancelled by the user")
    )
      return null;
    throw error;
  }
  const file = directory.createFile(name, mimeType);
  try {
    file.write(content);
  } catch (error) {
    file.delete();
    throw error;
  }
  return file.name;
}
