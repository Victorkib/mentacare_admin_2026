'use client';

import type React from 'react';
import { useState, useEffect } from 'react';
import Breadcrumb from '../../components/Breadcrumbs/Breadcrumb';
import {
  useRegisterAdminMutation,
  useGetAdminsQuery,
  useDeleteAdminMutation,
} from '@/services/api';
import { useSelector } from 'react-redux';
import type { RootState } from '../../redux/store';

const AdminSettings: React.FC = () => {
  const { userInfo } = useSelector((state: RootState) => state.auth);
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [newAdminRole, setNewAdminRole] = useState('admin'); // Default role
  const [formMessage, setFormMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [registerAdmin, { isLoading: isRegistering, error: registerError }] =
    useRegisterAdminMutation();
  const {
    data: admins,
    isLoading: isLoadingAdmins,
    error: adminsError,
    refetch,
  } = useGetAdminsQuery(undefined, {
    skip: userInfo?.role !== 'super_admin', // Only fetch if super_admin
  });
  const [deleteAdmin, { isLoading: isDeleting }] = useDeleteAdminMutation();

  useEffect(() => {
    if (registerError) {
      setFormMessage({
        type: 'error',
        text:
          (registerError as any)?.data?.message || 'Failed to register admin',
      });
    }
  }, [registerError]);

  useEffect(() => {
    if (adminsError) {
      setFormMessage({
        type: 'error',
        text: (adminsError as any)?.data?.message || 'Failed to fetch admins',
      });
    }
  }, [adminsError]);

  const handleRegisterAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormMessage(null);
    try {
      await registerAdmin({
        name: newAdminName,
        email: newAdminEmail,
        password: newAdminPassword,
        role: newAdminRole,
        permissions: [], // You might want a UI to select permissions later
      }).unwrap();
      setFormMessage({
        type: 'success',
        text: 'Admin registered successfully!',
      });
      setNewAdminName('');
      setNewAdminEmail('');
      setNewAdminPassword('');
      setNewAdminRole('admin');
      refetch(); // Refetch admin list after successful registration
    } catch (err: any) {
      setFormMessage({
        type: 'error',
        text: err?.data?.message || 'Failed to register admin',
      });
    }
  };

  const handleDeleteAdmin = async (adminId: string) => {
    if (window.confirm('Are you sure you want to delete this admin?')) {
      setFormMessage(null);
      try {
        await deleteAdmin(adminId).unwrap();
        setFormMessage({
          type: 'success',
          text: 'Admin deleted successfully!',
        });
        refetch(); // Refetch admin list after successful deletion
      } catch (err: any) {
        setFormMessage({
          type: 'error',
          text: err?.data?.message || 'Failed to delete admin',
        });
      }
    }
  };

  if (userInfo?.role !== 'super_admin') {
    return (
      <div className="flex h-96 items-center justify-center">
        <p className="text-xl font-medium text-red-500">
          You do not have permission to view this page.
        </p>
      </div>
    );
  }

  return (
    <>
      <Breadcrumb pageName="Admin Settings" />

      <div className="rounded-sm border border-stroke bg-white p-6 shadow-default dark:border-strokedark dark:bg-boxdark">
        <h3 className="text-xl font-semibold text-black dark:text-white mb-6">
          Register New Admin
        </h3>
        {formMessage && (
          <div
            className={`p-3 mb-4 rounded ${
              formMessage.type === 'success'
                ? 'bg-green-100 text-green-700'
                : 'bg-red-100 text-red-700'
            }`}
          >
            {formMessage.text}
          </div>
        )}
        <form
          onSubmit={handleRegisterAdmin}
          className="grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          <div>
            <label className="mb-2.5 block font-medium text-black dark:text-white">
              Name
            </label>
            <input
              type="text"
              placeholder="Enter admin name"
              value={newAdminName}
              onChange={(e) => setNewAdminName(e.target.value)}
              required
              className="w-full rounded-lg border border-stroke bg-transparent py-3 px-4 text-black outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:text-white dark:focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-2.5 block font-medium text-black dark:text-white">
              Email
            </label>
            <input
              type="email"
              placeholder="Enter admin email"
              value={newAdminEmail}
              onChange={(e) => setNewAdminEmail(e.target.value)}
              required
              className="w-full rounded-lg border border-stroke bg-transparent py-3 px-4 text-black outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:text-white dark:focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-2.5 block font-medium text-black dark:text-white">
              Password
            </label>
            <input
              type="password"
              placeholder="Enter password"
              value={newAdminPassword}
              onChange={(e) => setNewAdminPassword(e.target.value)}
              required
              className="w-full rounded-lg border border-stroke bg-transparent py-3 px-4 text-black outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:text-white dark:focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-2.5 block font-medium text-black dark:text-white">
              Role
            </label>
            <div className="relative z-20 bg-white dark:bg-form-input">
              <select
                value={newAdminRole}
                onChange={(e) => setNewAdminRole(e.target.value)}
                className="relative w-full appearance-none rounded border border-stroke bg-transparent py-3 pl-5 pr-10 text-black outline-none focus:border-primary active:border-primary dark:border-form-strokedark dark:bg-form-input dark:text-white dark:focus:border-primary"
              >
                <option value="admin">Admin</option>
                <option value="super_admin">Super Admin</option>
              </select>
              <span className="absolute top-1/2 right-4 -translate-y-1/2">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <g opacity="0.8">
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M11.2929 15.4142L5.29289 9.41421C4.90237 9.02369 4.90237 8.39052 5.29289 8C5.68342 7.60948 6.31658 7.60948 6.70711 8L12 13.2929L17.2929 8C17.6834 7.60948 18.3166 7.60948 18.7071 8C19.0976 8.39052 19.0976 9.02369 18.7071 9.41421L12.7071 15.4142C12.3166 15.8047 11.6834 15.8047 11.2929 15.4142Z"
                      fill="#637381"
                    ></path>
                  </g>
                </svg>
              </span>
            </div>
          </div>
          <div className="md:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={isRegistering}
              className="flex justify-center rounded bg-primary py-2 px-6 font-medium text-gray hover:bg-opacity-90"
            >
              {isRegistering ? 'Registering...' : 'Register Admin'}
            </button>
          </div>
        </form>

        <h3 className="text-xl font-semibold text-black dark:text-white mt-8 mb-6">
          Existing Admins
        </h3>
        {isLoadingAdmins ? (
          <p>Loading admins...</p>
        ) : admins && admins.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full bg-white dark:bg-boxdark rounded-lg shadow-default">
              <thead>
                <tr className="bg-gray-2 dark:bg-meta-4">
                  <th className="py-4 px-4 font-medium text-black dark:text-white text-left">
                    Name
                  </th>
                  <th className="py-4 px-4 font-medium text-black dark:text-white text-left">
                    Email
                  </th>
                  <th className="py-4 px-4 font-medium text-black dark:text-white text-left">
                    Role
                  </th>
                  <th className="py-4 px-4 font-medium text-black dark:text-white text-left">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {admins.map(
                  (
                    admin: any, // Adjust 'any' to specific Admin type if defined
                  ) => (
                    <tr
                      key={admin._id}
                      className="border-b border-stroke dark:border-strokedark last:border-b-0"
                    >
                      <td className="py-4 px-4 text-black dark:text-white">
                        {admin.name}
                      </td>
                      <td className="py-4 px-4 text-black dark:text-white">
                        {admin.email}
                      </td>
                      <td className="py-4 px-4 text-black dark:text-white">
                        {admin.role}
                      </td>
                      <td className="py-4 px-4">
                        {userInfo?._id !== admin._id && ( // Prevent admin from deleting themselves
                          <button
                            onClick={() => handleDeleteAdmin(admin._id)}
                            disabled={isDeleting}
                            className="text-red-600 hover:text-red-800 disabled:opacity-50"
                          >
                            {isDeleting ? 'Deleting...' : 'Delete'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <p>No admins found.</p>
        )}
      </div>
    </>
  );
};

export default AdminSettings;
