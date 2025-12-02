import React, { useState, useEffect } from 'react';
import { db } from '../services/dataService';
import { AppUser } from '../types';
import { Shield, ShieldOff, Search, UserCog, UserPlus, FilePlus, Clipboard, X } from 'lucide-react';

export const ManageUsers: React.FC = () => {
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [addingUser, setAddingUser] = useState(false);
  
  // Bulk Import State
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [bulkText, setBulkText] = useState('');

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    setLoading(true);
    const data = await db.getUsers();
    setUsers(data);
    setLoading(false);
  };

  const handleToggleRole = async (uid: string, currentRole: 'admin' | 'viewer') => {
    const newRole = currentRole === 'admin' ? 'viewer' : 'admin';
    try {
      await db.updateUserRole(uid, newRole);
      // Optimistic update
      setUsers(users.map(u => u.uid === uid ? { ...u, role: newRole } : u));
    } catch (error) {
      alert("Failed to update role. You cannot change the primary admin's role.");
    }
  };

  const handleAddUser = async () => {
    if (!newEmail.trim()) return;
    setAddingUser(true);
    try {
      await db.addUser(newEmail, 'viewer'); // Default to viewer
      setNewEmail('');
      await loadUsers(); // Reload list
    } catch (error: any) {
      alert(error.message || "Failed to add user.");
    } finally {
      setAddingUser(false);
    }
  };

  const handleBulkImport = async () => {
    if (!bulkText.trim()) return;
    
    // Split by comma, newline, space, or semicolon
    const emails = bulkText.split(/[\n,;\s]+/).map(e => e.trim()).filter(e => e.includes('@')); // Basic validation

    if (emails.length === 0) {
      alert("No valid emails found.");
      return;
    }

    if (window.confirm(`Attempting to import ${emails.length} users. Continue?`)) {
      setAddingUser(true);
      try {
        const added = await db.addUsers(emails, 'viewer');
        alert(`Successfully added ${added} new users. (${emails.length - added} were duplicates or skipped)`);
        setBulkText('');
        setShowBulkImport(false);
        await loadUsers();
      } catch (e) {
        alert("Error during bulk import.");
      } finally {
        setAddingUser(false);
      }
    }
  };

  const filteredUsers = users.filter(u => 
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-lg shadow border-b-4 border-sheriff-slate">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <UserCog size={28} className="text-sheriff-slate" />
            <div>
              <h2 className="text-2xl font-bold text-gray-800">User Management</h2>
              <p className="text-gray-500 text-sm">Manage application access and permissions.</p>
            </div>
          </div>
          <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search users..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-sheriff-gold w-full"
            />
          </div>
        </div>
      </div>

      {/* Add User / Bulk Import Controls */}
      <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
        <div className="flex justify-between items-center mb-3">
           <h3 className="text-sm font-bold text-gray-700 uppercase">Add Authorized Users</h3>
           <button 
             onClick={() => setShowBulkImport(!showBulkImport)}
             className={`text-xs flex items-center gap-1 font-bold ${showBulkImport ? 'text-red-600' : 'text-blue-600 hover:underline'}`}
           >
             {showBulkImport ? <><X size={14}/> Close Bulk Import</> : <><FilePlus size={14}/> Bulk Import</>}
           </button>
        </div>

        {!showBulkImport ? (
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="email"
              placeholder="Enter email address (e.g. deputy@gcso.gov)"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-sheriff-gold outline-none"
            />
            <button
              onClick={handleAddUser}
              disabled={!newEmail.trim() || addingUser}
              className="flex items-center justify-center gap-2 bg-green-600 text-white px-6 py-2 rounded font-semibold hover:bg-green-700 disabled:opacity-50 transition-colors"
            >
              <UserPlus size={18} />
              {addingUser ? 'Adding...' : 'Add Viewer'}
            </button>
          </div>
        ) : (
          <div className="animate-fadeIn">
            <p className="text-xs text-gray-500 mb-2">Paste a list of emails separated by commas, spaces, or newlines.</p>
            <textarea 
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              className="w-full h-32 p-3 border border-gray-300 rounded focus:ring-2 focus:ring-sheriff-gold outline-none text-sm mb-3 font-mono"
              placeholder="officer1@gcso.gov, officer2@gcso.gov..."
            />
            <div className="flex justify-end gap-2">
              <button 
                onClick={() => setShowBulkImport(false)}
                className="px-4 py-2 text-gray-600 hover:text-gray-900 text-sm"
              >
                Cancel
              </button>
              <button 
                onClick={handleBulkImport}
                disabled={!bulkText.trim() || addingUser}
                className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded font-bold hover:bg-blue-700 disabled:opacity-50 text-sm"
              >
                <Clipboard size={16} /> Process Bulk Import
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden border border-gray-200">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredUsers.map((user) => (
              <tr key={user.uid} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="ml-4">
                      <div className="text-sm font-medium text-gray-900">{user.email}</div>
                      {user.email === 'cscharpf@greenecountymo.gov' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800 mt-1">
                          Primary Admin
                        </span>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                    user.role === 'admin' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                  }`}>
                    {user.role.toUpperCase()}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {new Date(user.createdAt).toLocaleDateString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  {user.email !== 'cscharpf@greenecountymo.gov' && (
                    <button
                      onClick={() => handleToggleRole(user.uid, user.role)}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 border rounded text-xs font-medium transition-colors ${
                        user.role === 'admin' 
                          ? 'border-red-300 text-red-700 bg-red-50 hover:bg-red-100' 
                          : 'border-green-300 text-green-700 bg-green-50 hover:bg-green-100'
                      }`}
                    >
                      {user.role === 'admin' ? (
                        <>
                          <ShieldOff size={14} /> Demote
                        </>
                      ) : (
                        <>
                          <Shield size={14} /> Promote
                        </>
                      )}
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-12 text-center text-gray-500">
                  No users found matching "{searchTerm}"
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};