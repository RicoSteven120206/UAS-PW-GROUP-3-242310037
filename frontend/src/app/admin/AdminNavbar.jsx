'use client'

import Link from "next/link";
import { usePathname } from 'next/navigation';
import React, { useState, useEffect } from 'react';
import { FaBars, FaTimes, FaChevronDown, FaChevronRight } from 'react-icons/fa';

const navLinks = [
  { name: 'Dashboard', href: '/admin/dashboard' },
  {
    name: 'Management',
    href: null,           
    children: [
      { name: 'Category' , href: '/admin/kategori' },
      { name: 'Course', href: '/admin/kursus' },
      { name: 'Quiz',   href: '/admin/quiz' },
    ],
  },
  { name: 'Review', href: '/admin/review' },
  { name: 'Logout',   href: '/login' },
];

// ── Komponen item tunggal ──────────────────────────────────────────
function NavItem({ link, sidebarOpen, onClick }) {
  const pathname = usePathname();
  const isActive = pathname === link.href;

  return (
    <Link
      href={link.href}
      onClick={onClick}
      className={`
        py-2 rounded-md transition-colors flex items-center whitespace-nowrap overflow-hidden
        ${sidebarOpen ? 'px-3 justify-start' : 'px-0 justify-center'}
        ${isActive
          ? 'bg-primary-light text-primary-dark font-semibold'
          : 'hover:bg-primary hover:text-white'}
      `}
    >
      {sidebarOpen ? link.name : (
        <span className="font-bold text-sm">{link.name.charAt(0)}</span>
      )}
    </Link>
  );
}

// ── Komponen parent dengan accordion ──────────────────────────────
function NavGroup({ group, sidebarOpen, onChildClick }) {
  const pathname   = usePathname();
  // Aktif bila salah satu child sedang aktif
  const isChildActive = group.children.some((c) => pathname === c.href);
  const [expanded, setExpanded] = useState(isChildActive);

  // Auto-buka accordion jika halaman saat ini adalah child-nya
  useEffect(() => {
    if (isChildActive) setExpanded(true);
  }, [isChildActive]);

  return (
    <div>
      {/* ── Tombol parent ── */}
      <button
        onClick={() => setExpanded((prev) => !prev)}
        className={`
          w-full py-2 rounded-md transition-colors flex items-center
          whitespace-nowrap overflow-hidden cursor-pointer
          ${sidebarOpen ? 'px-3 justify-between' : 'px-0 justify-center'}
          ${isChildActive
            ? 'bg-primary text-white'
            : 'hover:bg-primary hover:text-white'}
        `}
      >
        {/* Label / initial */}
        {sidebarOpen ? (
          <span>{group.name}</span>
        ) : (
          <span className="font-bold text-sm">{group.name.charAt(0)}</span>
        )}

        {/* Ikon chevron — hanya tampil saat sidebar terbuka */}
        {sidebarOpen && (
          <span className="ml-auto transition-transform duration-200">
            {expanded ? <FaChevronDown className="text-xs" /> : <FaChevronRight className="text-xs" />}
          </span>
        )}
      </button>

      {/* ── Sub-nav (accordion) — hanya tampil saat sidebar terbuka & expanded ── */}
      {sidebarOpen && expanded && (
        <div className="mt-1 ml-3 flex flex-col gap-1 border-l-2 border-primary pl-2">
          {group.children.map((child) => {
            const isActive = pathname === child.href;
            return (
              <Link
                key={child.name}
                href={child.href}
                onClick={onChildClick}
                className={`
                  py-1.5 px-3 rounded-md text-sm transition-colors
                  flex items-center whitespace-nowrap
                  ${isActive
                    ? 'bg-primary-light text-primary-dark font-semibold'
                    : 'hover:bg-primary hover:text-white'}
                `}
              >
                {child.name}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Sidebar desktop ────────────────────────────────────────────────
export default function AdminNavbar() {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className={`
      bg-primary-dark text-white h-screen transition-all duration-300 ease-in-out
      flex flex-col hidden lg:flex
      ${sidebarOpen ? 'w-64' : 'w-20'}
    `}>
      {/* Header sidebar */}
      <div className={`
        p-4 flex items-center h-16 border-b border-primary
        ${sidebarOpen ? 'justify-between' : 'justify-center'}
      `}>
        {sidebarOpen && (
          <span className="font-bold text-xl whitespace-nowrap overflow-hidden transition-all">
            Admin Pages
          </span>
        )}
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 rounded-md hover:bg-primary transition-colors cursor-pointer"
        >
          <FaBars className="text-xl" />
        </button>
      </div>

      {/* Daftar navigasi */}
      <div className={`flex flex-col gap-2 m-3 ${!sidebarOpen && 'items-center'}`}>
        {navLinks.map((link) =>
          link.children ? (
            // Parent dengan sub-nav
            <NavGroup
              key={link.name}
              group={link}
              sidebarOpen={sidebarOpen}
            />
          ) : (
            // Item biasa
            <NavItem
              key={link.name}
              link={link}
              sidebarOpen={sidebarOpen}
            />
          )
        )}
      </div>
    </div>
  );
}

// ── Modal sidebar mobile ───────────────────────────────────────────
export function ModalBars({ isOpen, onClose }) {
  const pathname = usePathname();

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Drawer */}
      <div className={`
        fixed top-0 left-0 z-50 bg-primary-dark text-white h-screen
        flex flex-col w-64 transition-transform duration-300 ease-in-out lg:hidden
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Header drawer */}
        <div className="p-4 flex items-center h-16 border-b border-primary justify-between">
          <span className="font-bold text-xl whitespace-nowrap overflow-hidden">
            Admin Pages
          </span>
          <button
            onClick={onClose}
            className="p-2 rounded-md hover:bg-primary transition-colors cursor-pointer"
          >
            <FaTimes className="text-xl" />
          </button>
        </div>

        {/* Daftar navigasi mobile — selalu expanded */}
        <div className="flex flex-col gap-2 mt-4 p-2">
          {navLinks.map((link) =>
            link.children ? (
              // Parent dengan sub-nav — mobile selalu gunakan sidebarOpen=true
              <NavGroup
                key={link.name}
                group={link}
                sidebarOpen={true}
                onChildClick={onClose}
              />
            ) : (
              <Link
                key={link.name}
                href={link.href}
                onClick={onClose}
                className={`
                  py-2 px-3 rounded-md transition-colors flex items-center whitespace-nowrap
                  ${pathname === link.href
                    ? 'bg-primary-light text-primary-dark font-semibold'
                    : 'hover:bg-primary hover:text-white'}
                `}
              >
                {link.name}
              </Link>
            )
          )}
        </div>
      </div>
    </>
  );
}