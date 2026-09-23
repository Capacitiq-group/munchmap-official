import { useState } from "react";
import { SavedAddress, User } from "@/types";
import { useAddAddress, useUpdateAddress, useDeleteAddress } from "@/api/MyUserApi";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Badge } from "./ui/badge";
import { MapPin, Plus, Pencil, Trash2, Star } from "lucide-react";

type Props = {
  user: User;
};

type AddressFormState = {
  label: string;
  addressLine1: string;
  city: string;
  country: string;
};

const EMPTY_FORM: AddressFormState = { label: "", addressLine1: "", city: "", country: "" };

const AddressManager = ({ user }: Props) => {
  const { addAddress, isLoading: isAdding } = useAddAddress();
  const { updateAddress, isLoading: isUpdating } = useUpdateAddress();
  const { deleteAddress } = useDeleteAddress();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [form, setForm] = useState<AddressFormState>(EMPTY_FORM);

  const addresses = user.addresses || [];

  const startEdit = (address: SavedAddress) => {
    setEditingId(address._id);
    setForm({
      label: address.label || "",
      addressLine1: address.addressLine1,
      city: address.city,
      country: address.country,
    });
  };

  const handleAdd = async () => {
    if (!form.addressLine1 || !form.city || !form.country) return;
    await addAddress(form);
    setForm(EMPTY_FORM);
    setShowAddForm(false);
  };

  const handleUpdate = async () => {
    if (!editingId) return;
    await updateAddress({ addressId: editingId, ...form });
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleSetDefault = async (address: SavedAddress) => {
    await updateAddress({
      addressId: address._id,
      addressLine1: address.addressLine1,
      city: address.city,
      country: address.country,
      label: address.label,
      isDefault: true,
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          Saved addresses
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {addresses.length === 0 && !showAddForm && (
          <p className="text-sm text-muted-foreground">
            No saved addresses yet — add one so checkout is faster next time.
          </p>
        )}

        {addresses.map((address) =>
          editingId === address._id ? (
            <AddressForm
              key={address._id}
              form={form}
              setForm={setForm}
              onSave={handleUpdate}
              onCancel={() => setEditingId(null)}
              isLoading={isUpdating}
            />
          ) : (
            <div
              key={address._id}
              className="flex items-start justify-between border rounded-lg p-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm">{address.label || "Address"}</span>
                  {address.isDefault && (
                    <Badge variant="outline" className="gap-1 text-xs">
                      <Star className="h-3 w-3" /> Default
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">
                  {address.addressLine1}, {address.city}, {address.country}
                </p>
              </div>
              <div className="flex gap-1">
                {!address.isDefault && (
                  <Button variant="ghost" size="sm" onClick={() => handleSetDefault(address)}>
                    Set default
                  </Button>
                )}
                <Button variant="ghost" size="sm" onClick={() => startEdit(address)}>
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button variant="ghost" size="sm" onClick={() => deleteAddress(address._id)}>
                  <Trash2 className="h-3.5 w-3.5 text-munchmap-tomato" />
                </Button>
              </div>
            </div>
          )
        )}

        {showAddForm ? (
          <AddressForm
            form={form}
            setForm={setForm}
            onSave={handleAdd}
            onCancel={() => {
              setShowAddForm(false);
              setForm(EMPTY_FORM);
            }}
            isLoading={isAdding}
          />
        ) : (
          <Button variant="outline" onClick={() => setShowAddForm(true)} className="gap-1.5">
            <Plus className="h-4 w-4" /> Add address
          </Button>
        )}
      </CardContent>
    </Card>
  );
};

const AddressForm = ({
  form,
  setForm,
  onSave,
  onCancel,
  isLoading,
}: {
  form: AddressFormState;
  setForm: (f: AddressFormState) => void;
  onSave: () => void;
  onCancel: () => void;
  isLoading: boolean;
}) => (
  <div className="border rounded-lg p-3 space-y-3">
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1">
        <Label>Label</Label>
        <Input
          value={form.label}
          onChange={(e) => setForm({ ...form, label: e.target.value })}
          placeholder="Home, Work, ..."
        />
      </div>
      <div className="space-y-1">
        <Label>Address</Label>
        <Input
          value={form.addressLine1}
          onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
        />
      </div>
      <div className="space-y-1">
        <Label>City</Label>
        <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
      </div>
      <div className="space-y-1">
        <Label>Country</Label>
        <Input
          value={form.country}
          onChange={(e) => setForm({ ...form, country: e.target.value })}
        />
      </div>
    </div>
    <div className="flex gap-2">
      <Button size="sm" onClick={onSave} disabled={isLoading}>
        Save
      </Button>
      <Button size="sm" variant="ghost" onClick={onCancel}>
        Cancel
      </Button>
    </div>
  </div>
);

export default AddressManager;
