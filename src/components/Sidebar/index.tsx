'use client';

import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  FileText,
  Calendar,
  Settings,
  UserCheck,
  BarChart2,
  ChevronDown,
  Menu,
} from 'lucide-react';
import SidebarLinkGroup from './SidebarLinkGroup';
import Logo from '../../images/logo/mental-health.png';
import { useSelector } from 'react-redux';
import type { RootState } from '../../redux/store';

interface SidebarProps {
  sidebarOpen: boolean;
  setSidebarOpen: (arg: boolean) => void;
}

interface MenuItem {
  label: string;
  icon: React.ComponentType<any>;
  activeCondition: (pathname: string) => boolean;
  path?: string; // ✅ Add this line
  subItems: {
    label: string;
    path: string;
  }[];
}

interface MenuSection {
  title: string;
  items: MenuItem[];
}

const Sidebar = ({ sidebarOpen, setSidebarOpen }: SidebarProps) => {
  const location = useLocation();
  const { pathname } = location;
  const trigger = useRef<HTMLButtonElement>(null);
  const sidebar = useRef<HTMLElement>(null);

  const { userInfo } = useSelector((state: RootState) => state.auth);
  console.log('User Info:', userInfo);

  const storedSidebarExpanded = localStorage.getItem('sidebar-expanded');
  const [sidebarExpanded, setSidebarExpanded] = useState(
    storedSidebarExpanded === null ? false : storedSidebarExpanded === 'true',
  );

  // Menu sections
  const menuSections: MenuSection[] = [
    {
      title: 'SIDEBAR NAVIGATION',
      items: [
        {
          label: 'Dashboard',
          icon: LayoutDashboard,
          activeCondition: (pathname) =>
            pathname === '/' || pathname.includes('dashboard'),
          subItems: [{ label: 'Overview', path: '/' }],
        },
        {
          label: 'Patients',
          icon: Users,
          activeCondition: (pathname) => pathname.includes('patients'),
          subItems: [
            { label: 'Patient Dashboard', path: '/patients' },
            {
              label: 'View History & Therapy Sessions',
              path: '/patients/:id/history',
            },
            { label: 'Assign Therapist', path: '/patients/assign-therapist' },
            { label: 'Flag for Special Attention', path: '/patients/flag' },
            { label: 'Upload/View Documents', path: '/patients/documents' },
          ],
        },
        {
          label: 'Therapists',
          icon: UserCheck,
          activeCondition: (pathname) => pathname.includes('therapists'),
          subItems: [
            { label: 'List Therapists', path: '/therapists' },
            { label: 'Assign Patients', path: '/therapists/assign-patients' },
            { label: 'Track Performance', path: '/therapists/performance' },
            { label: 'Verify Credentials', path: '/therapists/credentials' },
            {
              label: 'Availability Calendar',
              path: '/therapists/availability',
            },
          ],
        },
        {
          label: 'Sessions',
          icon: Calendar,
          activeCondition: (pathname) => pathname.includes('sessions'),
          subItems: [
            { label: 'Schedule & Calendar View', path: '/sessions' },
            { label: 'Session Notes & Documents', path: '/sessions/notes' },
            { label: 'Missed / Rescheduled Alerts', path: '/sessions/alerts' },
            { label: 'Progress Tracking', path: '/sessions/progress' },
          ],
        },
        {
          label: 'Reports & Analytics',
          icon: BarChart2,
          activeCondition: (pathname) =>
            pathname.includes('reports') || pathname.includes('analytics'),
          subItems: [],
        },
        {
          label: 'Compliance & Documentation',
          icon: FileText,
          activeCondition: (pathname) =>
            pathname.includes('compliance') ||
            pathname.includes('documentation'),
          subItems: [],
        },
      ].filter((item) => {
        // Conditionally include Admin Settings based on role
        if (item.label === 'Admin Settings') {
          return userInfo?.role === 'super_admin';
        }
        return true;
      }),
    },
  ];

  // Add Admin Settings as a separate item if super_admin
  if (userInfo?.role === 'super_admin') {
    const adminSettingsItem: MenuItem = {
      label: 'Admin Settings',
      icon: Settings,
      activeCondition: (pathname) => pathname.includes('admin-settings'),
      path: '/admin-settings', // ✅ Add this line
      subItems: [],
    };

    // Check if it's already added to avoid duplicates
    const existingAdminSettings = menuSections[0].items.find(
      (item) => item.label === 'Admin Settings',
    );
    if (!existingAdminSettings) {
      menuSections[0].items.push(adminSettingsItem);
    }
  }

  // Common styles
  const linkBaseStyles =
    'group relative flex items-center gap-2.5 rounded-sm px-4 py-2 font-medium text-bodydark1 duration-300 ease-in-out hover:bg-graydark dark:hover:bg-meta-4';
  const activeLinkStyles = 'bg-graydark dark:bg-meta-4';
  const subLinkStyles =
    'group relative flex items-center gap-2.5 rounded-md px-4 font-medium text-bodydark2 duration-300 ease-in-out hover:text-white';

  // Event handlers
  const handleClickOutside = (target: EventTarget | null) => {
    if (!sidebar.current || !trigger.current) return;
    if (
      !sidebarOpen ||
      sidebar.current.contains(target as Node) ||
      trigger.current.contains(target as Node)
    )
      return;
    setSidebarOpen(false);
  };

  const handleEscapeKey = (keyCode: number) => {
    if (!sidebarOpen || keyCode !== 27) return;
    setSidebarOpen(false);
  };

  const handleMenuClick = (e: React.MouseEvent, handleClick: () => void) => {
    e.preventDefault();
    sidebarExpanded ? handleClick() : setSidebarExpanded(true);
  };

  // Effects
  useEffect(() => {
    const clickHandler = ({ target }: MouseEvent) => handleClickOutside(target);
    document.addEventListener('click', clickHandler);
    return () => document.removeEventListener('click', clickHandler);
  });

  useEffect(() => {
    const keyHandler = ({ keyCode }: KeyboardEvent) => handleEscapeKey(keyCode);
    document.addEventListener('keydown', keyHandler);
    return () => document.removeEventListener('keydown', keyHandler);
  });

  useEffect(() => {
    localStorage.setItem('sidebar-expanded', sidebarExpanded.toString());
    const body = document.querySelector('body');
    if (sidebarExpanded) {
      body?.classList.add('sidebar-expanded');
    } else {
      body?.classList.remove('sidebar-expanded');
    }
  }, [sidebarExpanded]);

  // Components
  const MenuItemComponent: React.FC<{ item: MenuItem }> = ({ item }) => {
    const { label, icon: Icon, activeCondition, subItems } = item;
    const isActive = activeCondition(pathname);

    // If there are no sub-items, render as a direct NavLink
    if (subItems.length === 0) {
      return (
        <li>
          <NavLink
            to={item.path || '#'} // Use item.path if available, otherwise '#'
            className={({ isActive: navIsActive }) =>
              `${linkBaseStyles} ${
                navIsActive || isActive ? activeLinkStyles : ''
              }`
            }
          >
            <Icon className="fill-current" width="18" height="18" />
            {label}
          </NavLink>
        </li>
      );
    }

    return (
      <SidebarLinkGroup activeCondition={isActive}>
        {(handleClick, open) => (
          <React.Fragment>
            <NavLink
              to="#"
              className={`${linkBaseStyles} ${
                isActive ? activeLinkStyles : ''
              }`}
              onClick={(e) => handleMenuClick(e, handleClick)}
            >
              <Icon className="fill-current" width="18" height="18" />
              {label}
              <ChevronDown
                className={`absolute right-4 top-1/2 -translate-y-1/2 fill-current transition-transform ${
                  open ? 'rotate-180' : ''
                }`}
                width="20"
                height="20"
              />
            </NavLink>
            <div
              className={`translate transform overflow-hidden ${
                !open ? 'hidden' : ''
              }`}
            >
              <ul className="mt-4 mb-5.5 flex flex-col gap-2.5 pl-6">
                {subItems.map((subItem, index) => (
                  <li key={index}>
                    <NavLink
                      to={subItem.path}
                      className={({ isActive: navIsActive }) =>
                        `${subLinkStyles} ${navIsActive ? '!text-white' : ''}`
                      }
                    >
                      {subItem.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          </React.Fragment>
        )}
      </SidebarLinkGroup>
    );
  };

  const MenuSectionComponent: React.FC<{ section: MenuSection }> = ({
    section,
  }) => (
    <div>
      <h3 className="mb-4 ml-4 text-sm font-semibold text-bodydark2">
        {section.title}
      </h3>
      <ul className="mb-6 flex flex-col gap-1.5">
        {section.items.map((item, index) => (
          <MenuItemComponent key={index} item={item} />
        ))}
      </ul>
    </div>
  );

  return (
    <aside
      ref={sidebar}
      className={`absolute left-0 top-0 z-9999 flex h-screen w-72.5 flex-col overflow-y-hidden bg-black duration-300 ease-linear dark:bg-boxdark lg:static lg:translate-x-0 ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      {/* Sidebar Header */}
      <div className="flex items-center justify-between gap-2 px-6 py-5.5 lg:py-6.5">
        <div className="flex items-center gap-2">
          <NavLink to="/">
            <img src={Logo || '/placeholder.svg'} alt="Logo" />
          </NavLink>
          <span className="text-2xl font-large text-white">Menta Care</span>
        </div>
        <button
          ref={trigger}
          onClick={() => setSidebarOpen(!sidebarOpen)}
          aria-controls="sidebar"
          aria-expanded={sidebarOpen}
          className="block lg:hidden"
        >
          <Menu className="fill-current" width="20" height="18" />
        </button>
      </div>

      {/* Sidebar Menu */}
      <div className="no-scrollbar flex flex-col overflow-y-auto duration-300 ease-linear">
        <nav className="mt-5 py-4 px-4 lg:mt-9 lg:px-6">
          {menuSections.map((section, index) => (
            <MenuSectionComponent key={index} section={section} />
          ))}
        </nav>
      </div>
    </aside>
  );
};

export default Sidebar;
