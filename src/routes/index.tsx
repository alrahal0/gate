import { createFileRoute } from "@tanstack/react-router";
import { SaverApp } from "@/components/saver-app";

export const Route = createFileRoute("/")({ component: SaverApp });
