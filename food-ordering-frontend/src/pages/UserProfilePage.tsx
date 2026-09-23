import { useState } from "react";
import { useGetMyUser, useUpdateMyUser } from "@/api/MyUserApi";
import UserProfileForm from "@/forms/user-profile-form/UserProfileForm";
import AddressManager from "@/components/AddressManager";
import NotificationSettings from "@/components/NotificationSettings";
import ChangePasswordForm from "@/components/ChangePasswordForm";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const UserProfilePage = () => {
  const { currentUser, isLoading: isGetLoading } = useGetMyUser();
  const { updateUser, isLoading: isUpdateLoading } = useUpdateMyUser();
  const [activeTab, setActiveTab] = useState("profile");

  if (isGetLoading) {
    return (
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>
              <Skeleton className="h-8 w-32" />
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-10 w-full" />
            </div>
            <Skeleton className="h-10 w-24" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!currentUser) {
    return <span>Unable to load user profile</span>;
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold">Account settings</h1>
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="w-full overflow-x-auto flex justify-start sm:inline-flex sm:w-auto">
          <TabsTrigger value="profile" className="whitespace-nowrap">
            Profile
          </TabsTrigger>
          <TabsTrigger value="addresses" className="whitespace-nowrap">
            Addresses
          </TabsTrigger>
          <TabsTrigger value="notifications" className="whitespace-nowrap">
            Notifications
          </TabsTrigger>
          {currentUser.authProvider !== "google" && (
            <TabsTrigger value="security" className="whitespace-nowrap">
              Security
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="profile">
          <UserProfileForm
            currentUser={currentUser}
            onSave={updateUser}
            isLoading={isUpdateLoading}
          />
        </TabsContent>
        <TabsContent value="addresses">
          <AddressManager user={currentUser} />
        </TabsContent>
        <TabsContent value="notifications">
          <NotificationSettings user={currentUser} />
        </TabsContent>
        {currentUser.authProvider !== "google" && (
          <TabsContent value="security">
            <ChangePasswordForm />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
};

export default UserProfilePage;
