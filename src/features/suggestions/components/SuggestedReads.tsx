"use client";
import { Plus, X } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { Spinner } from "@/components/ui/Spinner";
import { SearchBookDetailsDrawer } from "@/features/search/components/SearchBookDetailsDrawer";
import { useAddSuggestedBook } from "../api/useAddSuggestedBook";
import { useDismissSuggestion } from "../api/useDismissSuggestion";
import { useFetchSuggestionDetails } from "../api/useFetchSuggestionDetails";
import { useFetchSuggestions } from "../api/useFetchSuggestions";
import { SEARCH_PAGE_SUGGESTIONS } from "../constants";
import type { Suggestion } from "../types/suggestions.types";
import { arrangeSuggestions } from "../utils/arrangeSuggestions";
import { shuffleBySeed } from "../utils/shuffleBySeed";

/** Books like your recent reads, shown on the search page before you search. */
export const SuggestedReads = () => {
	const suggestions = useFetchSuggestions();
	const dismiss = useDismissSuggestion();
	const add = useAddSuggestedBook();
	const [selected, setSelected] = useState<Suggestion | null>(null);
	// A new pick of suggestions each visit, stable while the page is open.
	const [seed] = useState(() => Math.random());
	const details = useFetchSuggestionDetails(selected);

	const addSuggestion = (suggestion: Suggestion) =>
		add.mutate(
			{
				suggestionId: suggestion.id,
				title: suggestion.title,
				author: suggestion.author,
			},
			{ onSuccess: () => setSelected(null) },
		);

	if (suggestions.isPending) {
		return (
			<div className="flex items-center gap-2 overflow-hidden px-4 pt-6 text-sm text-paper-dim">
				<Spinner /> Finding books you might like…
			</div>
		);
	}

	if (suggestions.isError) {
		return (
			<div className="flex flex-col items-start gap-2 px-4 pt-6 text-sm text-paper-dim">
				<p>Couldn&apos;t load suggestions right now.</p>
				<button
					type="button"
					onClick={() => suggestions.refetch()}
					disabled={suggestions.isFetching}
					className="rounded-lg bg-surface px-3 py-1.5 text-xs font-semibold text-paper disabled:opacity-60"
				>
					Try again
				</button>
			</div>
		);
	}

	// Shuffling before arranging keeps the author/discovery mix but varies
	// which books fill it.
	const shown = arrangeSuggestions(
		shuffleBySeed(suggestions.data ?? [], seed, (item) => item.id),
		SEARCH_PAGE_SUGGESTIONS,
	);

	if (shown.length === 0) {
		return (
			<p className="px-4 pt-6 text-sm text-paper-dim">
				Add or finish a few books and suggestions will show up here.
			</p>
		);
	}

	return (
		<section className="flex flex-col gap-3 px-4 pt-4 pb-2">
			<h2 className="text-xs font-semibold uppercase tracking-widest text-stone-light">
				Suggested reads
			</h2>

			{add.isError && (
				<p
					role="alert"
					className="rounded-lg border border-red-900/60 bg-red-950/30 px-3 py-2 text-sm text-red-200"
				>
					{add.error.message}
				</p>
			)}

			<ul className="flex flex-col gap-2.5">
				{shown.map((suggestion) => {
					const isAdding =
						add.isPending && add.variables?.suggestionId === suggestion.id;

					return (
						<li
							key={suggestion.id}
							className="flex items-stretch overflow-hidden rounded-xl border border-stone bg-surface-raised"
						>
							<button
								type="button"
								aria-label={`Show details for ${suggestion.title}`}
								onClick={() => setSelected(suggestion)}
								className="flex min-w-0 flex-1 items-stretch text-left"
							>
								<div className="w-[68px] shrink-0 bg-stone">
									{suggestion.cover && (
										<Image
											src={suggestion.cover}
											alt=""
											className="h-full w-full object-cover"
											width={100}
											height={150}
										/>
									)}
								</div>
								<div className="flex min-w-0 flex-1 flex-col justify-between gap-1 px-3 py-3">
									<div>
										<p className="line-clamp-2 font-lora text-sm font-semibold leading-tight text-paper">
											{suggestion.title}
										</p>
										<p className="mt-0.5 truncate text-xs text-paper-dim">
											{suggestion.author}
											{suggestion.releaseYear
												? ` · ${suggestion.releaseYear}`
												: null}
										</p>
									</div>
									<p className="line-clamp-2 text-xs text-amber-bright">
										{suggestion.reason}
									</p>
								</div>
							</button>
							<div className="flex flex-col items-center justify-between py-2 pr-2">
								<button
									type="button"
									aria-label={`Not interested in ${suggestion.title}`}
									onClick={() => dismiss.mutate(suggestion.id)}
									className="flex size-8 items-center justify-center rounded-full text-stone-light"
								>
									<X size={15} />
								</button>
								<button
									type="button"
									aria-label={`Add ${suggestion.title} to TBR`}
									disabled={add.isPending}
									onClick={() => addSuggestion(suggestion)}
									className="flex size-9 items-center justify-center rounded-full bg-amber text-night transition-all active:scale-90 disabled:opacity-60"
								>
									{isAdding ? <Spinner /> : <Plus size={15} />}
								</button>
							</div>
						</li>
					);
				})}
			</ul>
			<SearchBookDetailsDrawer
				book={details.data ?? null}
				isAdded={false}
				isAdding={add.isPending}
				onAdd={() => selected && addSuggestion(selected)}
				onClose={() => setSelected(null)}
			/>
		</section>
	);
};
