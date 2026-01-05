"use client";

import { useState } from "react";

interface ConfusionPoint {
	quote: string;
	thought: string;
	whyItDidntWork: string;
	priority?: number;
}

interface AnalysisResult {
	persona: string;
	whatIDo: string;
	verdict: string;
	clarityScore: number;
	makesSense: boolean;
	biggestIssue?: string;
	confusionPoints: ConfusionPoint[];
	momentYouLostMe: string;
	whenILostAttention?: string;
	whatWouldHaveHelped?: string;
	whatWorked?: string;
	whatsMissing?: string[];
	quickTakeaways?: string[];
	uncertaintySignal?: string;
}

export default function Home() {
	const [url, setUrl] = useState("");
	const [targetUser, setTargetUser] = useState("");
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [result, setResult] = useState<AnalysisResult | null>(null);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setLoading(true);
		setError(null);
		setResult(null);

		try {
			const response = await fetch("/api/analyze", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify({
					url,
					targetUser: targetUser.trim() || undefined,
				}),
			});

			if (!response.ok) {
				const data = await response.json();
				throw new Error(data.error || "Analysis failed");
			}

			const data = await response.json();
			setResult(data);
		} catch (err) {
			setError(
				err instanceof Error ? err.message : "Something went wrong"
			);
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className='min-h-screen relative'>
			{/* Background Image with Overlay */}
			<div
				className='fixed inset-0 z-0'
				style={{
					backgroundImage: "url(/bg.jpg)",
					backgroundSize: "cover",
					backgroundPosition: "center",
					backgroundAttachment: "fixed",
				}}>
				<div className='absolute inset-0 bg-black/50 backdrop-blur-[1px]'></div>
			</div>

			{/* Content */}
			<div className='relative z-10'>
				<div className='mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12 md:py-16 lg:px-8'>
					{/* Buy Me a Coffee */}
					<div className='mb-4 sm:mb-4 text-center'>
						<a
							href='https://buymeacoffee.com/aahiknsv'
							target='_blank'
							rel='noopener noreferrer'
							className='inline-flex items-center gap-2 px-4 py-2.5 sm:px-8 sm:py-2 border-2 border-yellow-500 hover:bg-yellow-500 rounded-full shadow-lg hover:shadow-xl transition-all font-medium text-sm sm:text-base'>
							<span className='text-lg sm:text-xl'>☕</span>
							<span className='text-white'>
								If you liked this project♥️ Buy me a coffee!
							</span>
						</a>
					</div>

					{/* Header */}
					<div className='mb-6 sm:mb-8 md:mb-10 text-center'>
						<h1 className='text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white mb-3 sm:mb-4 drop-shadow-lg'>
							doesitmakesense?
						</h1>
						<p className='text-base sm:text-lg md:text-xl text-white/90 font-light drop-shadow-md px-2'>
							Does this website make sense to a normal human in
							~10 seconds?
						</p>
					</div>

					{/* Form Card */}
					<div className='bg-white/95 backdrop-blur-sm rounded-xl sm:rounded-2xl shadow-2xl border border-white/20 p-4 sm:p-6 md:p-8 mb-8 sm:mb-10 md:mb-12'>
						<form
							onSubmit={handleSubmit}
							className='space-y-4 sm:space-y-5 md:space-y-6'>
							<div>
								<label
									htmlFor='url'
									className='block text-sm font-medium text-gray-900 mb-2.5'>
									Website URL
								</label>
								<input
									type='url'
									id='url'
									value={url}
									onChange={(e) => setUrl(e.target.value)}
									placeholder='https://example.com'
									required
									className='w-full px-4 py-3 sm:px-5 sm:py-3.5 text-sm sm:text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all bg-white text-gray-900 placeholder:text-gray-500 shadow-sm'
									disabled={loading}
								/>
							</div>

							<div>
								<label
									htmlFor='targetUser'
									className='block text-sm font-medium text-gray-900 mb-2.5'>
									Target User{" "}
									<span className='text-gray-500 font-normal'>
										(optional)
									</span>
								</label>
								<input
									type='text'
									id='targetUser'
									value={targetUser}
									onChange={(e) =>
										setTargetUser(e.target.value)
									}
									placeholder='e.g., Frontend developers, Product managers at B2B SaaS'
									className='w-full px-4 py-3 sm:px-5 sm:py-3.5 text-sm sm:text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all bg-white text-gray-900 placeholder:text-gray-500 shadow-sm'
									disabled={loading}
								/>
								<p className='mt-2.5 text-sm text-gray-600'>
									Who should understand this site? Leave blank
									if you don&apos;t have your target user
									figured out.
								</p>
							</div>

							<button
								type='submit'
								disabled={loading || !url}
								className='w-full px-5 py-3.5 sm:px-6 sm:py-4 bg-black text-white rounded-lg hover:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-medium text-sm sm:text-base shadow-lg hover:shadow-xl'>
								{loading ? "analyzing..." : "check clarity"}
							</button>
						</form>
					</div>

					{/* Error */}
					{error && (
						<div className='mb-6 sm:mb-8 p-4 sm:p-5 bg-red-50/95 backdrop-blur-sm border border-red-200 rounded-xl shadow-lg'>
							<p className='text-sm sm:text-base text-red-800'>
								{error}
							</p>
						</div>
					)}

					{/* Results */}
					{result && (
						<div className='space-y-4 sm:space-y-5 md:space-y-6'>
							{/* Clarity Score - Prominent at top */}
							<section className='bg-white/95 backdrop-blur-sm rounded-xl sm:rounded-2xl shadow-xl border border-gray-100 p-4 sm:p-6 md:p-8'>
								<div className='flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4'>
									<h2 className='text-xs font-semibold text-gray-500 uppercase tracking-wider'>
										Clarity Score
									</h2>
									<div className='flex items-center gap-3 sm:gap-4 w-full sm:w-auto justify-between sm:justify-start'>
										<span
											className={`text-3xl sm:text-4xl md:text-5xl font-light ${
												result.makesSense
													? "text-green-600"
													: "text-red-600"
											}`}>
											{result.clarityScore}/10
										</span>
										<span
											className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-full text-xs sm:text-sm font-medium ${
												result.makesSense
													? "bg-green-50 text-green-700 border border-green-200"
													: "bg-red-50 text-red-700 border border-red-200"
											}`}>
											{result.makesSense
												? "Makes Sense"
												: "Doesn't Make Sense"}
										</span>
									</div>
								</div>
							</section>

							{/* Biggest Issue - If present */}
							{result.biggestIssue && (
								<section className='bg-red-50/95 backdrop-blur-sm border-2 border-red-200 rounded-xl sm:rounded-2xl shadow-xl p-4 sm:p-6 md:p-8'>
									<h2 className='text-xs font-semibold text-red-700 uppercase tracking-wider mb-2 sm:mb-3'>
										Fix This First
									</h2>
									<p className='text-red-900 font-medium text-base sm:text-lg leading-relaxed'>
										{result.biggestIssue}
									</p>
								</section>
							)}

							{/* Persona */}
							<section className='bg-white/95 backdrop-blur-sm rounded-xl sm:rounded-2xl shadow-xl border border-gray-100 p-4 sm:p-6 md:p-8'>
								<h2 className='text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 sm:mb-4'>
									Persona
								</h2>
								<p className='text-gray-900 leading-relaxed whitespace-pre-line text-sm sm:text-base'>
									{result.persona}
								</p>
							</section>

							{/* What I Do */}
							<section className='bg-white/95 backdrop-blur-sm rounded-xl sm:rounded-2xl shadow-xl border border-gray-100 p-4 sm:p-6 md:p-8'>
								<h2 className='text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 sm:mb-4'>
									What I Understand
								</h2>
								<p className='text-gray-900 leading-relaxed whitespace-pre-line text-sm sm:text-base'>
									{result.whatIDo}
								</p>
							</section>

							{/* Verdict */}
							<section className='bg-white/95 backdrop-blur-sm rounded-xl sm:rounded-2xl shadow-xl border border-gray-100 p-4 sm:p-6 md:p-8'>
								<h2 className='text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 sm:mb-4'>
									Verdict
								</h2>
								<p className='text-gray-900 leading-relaxed whitespace-pre-line text-sm sm:text-base'>
									{result.verdict}
								</p>
							</section>

							{/* Confusion Points */}
							{result.confusionPoints &&
								result.confusionPoints.length > 0 && (
									<section className='bg-white/95 backdrop-blur-sm rounded-xl sm:rounded-2xl shadow-xl border border-gray-100 p-4 sm:p-6 md:p-8'>
										<h2 className='text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4 sm:mb-6'>
											Where I Got Confused
										</h2>
										<div className='space-y-6 sm:space-y-8'>
											{result.confusionPoints.map(
												(point, index) => (
													<div
														key={index}
														className='border-l-3 border-gray-300 pl-4 sm:pl-6'>
														{point.priority ===
															1 && (
															<div className='mb-3'>
																<span className='inline-block px-3 py-1.5 text-xs font-semibold bg-red-50 text-red-700 border border-red-200 rounded-full'>
																	Priority:
																	Fix First
																</span>
															</div>
														)}
														{point.priority ===
															2 && (
															<div className='mb-3'>
																<span className='inline-block px-3 py-1.5 text-xs font-semibold bg-yellow-50 text-yellow-700 border border-yellow-200 rounded-full'>
																	Priority:
																	Medium
																</span>
															</div>
														)}
														<div className='mb-3 sm:mb-4'>
															<span className='text-xs font-semibold text-gray-500 uppercase tracking-wide'>
																You said:
															</span>
															<p className='mt-2 text-gray-900 italic text-sm sm:text-base leading-relaxed'>
																&quot;
																{point.quote}
																&quot;
															</p>
														</div>
														<div className='mb-3 sm:mb-4'>
															<span className='text-xs font-semibold text-gray-500 uppercase tracking-wide'>
																I thought:
															</span>
															<p className='mt-2 text-gray-700 text-sm sm:text-base leading-relaxed'>
																{point.thought}
															</p>
														</div>
														<div>
															<span className='text-xs font-semibold text-gray-500 uppercase tracking-wide'>
																Why it
																didn&apos;t
																work:
															</span>
															<p className='mt-2 text-gray-700 text-sm sm:text-base leading-relaxed'>
																{
																	point.whyItDidntWork
																}
															</p>
														</div>
													</div>
												)
											)}
										</div>
									</section>
								)}

							{/* Moment You Lost Me */}
							<section className='bg-white/95 backdrop-blur-sm rounded-xl sm:rounded-2xl shadow-xl border border-gray-100 p-4 sm:p-6 md:p-8'>
								<h2 className='text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 sm:mb-4'>
									The Moment You Lost Me
								</h2>
								<p className='text-gray-900 leading-relaxed whitespace-pre-line text-sm sm:text-base'>
									{result.momentYouLostMe}
								</p>
							</section>

							{/* When I Lost Attention */}
							{result.whenILostAttention && (
								<section className='bg-white/95 backdrop-blur-sm rounded-xl sm:rounded-2xl shadow-xl border border-gray-100 p-4 sm:p-6 md:p-8'>
									<h2 className='text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 sm:mb-4'>
										When I Lost Attention
									</h2>
									<p className='text-gray-900 leading-relaxed text-sm sm:text-base'>
										{result.whenILostAttention}
									</p>
								</section>
							)}

							{/* What Would Have Helped */}
							{result.whatWouldHaveHelped && (
								<section className='bg-blue-50/95 backdrop-blur-sm border-2 border-blue-200 rounded-xl sm:rounded-2xl shadow-xl p-4 sm:p-6 md:p-8'>
									<h2 className='text-xs font-semibold text-blue-700 uppercase tracking-wider mb-3 sm:mb-4'>
										What Would Have Helped
									</h2>
									<p className='text-blue-900 leading-relaxed whitespace-pre-line text-sm sm:text-base'>
										{result.whatWouldHaveHelped}
									</p>
								</section>
							)}

							{/* What Worked */}
							{result.whatWorked && (
								<section className='bg-green-50/95 backdrop-blur-sm border border-green-200 rounded-xl sm:rounded-2xl shadow-xl p-4 sm:p-6 md:p-8'>
									<h2 className='text-xs font-semibold text-green-700 uppercase tracking-wider mb-3 sm:mb-4'>
										What Actually Worked
									</h2>
									<p className='text-green-900 leading-relaxed whitespace-pre-line text-sm sm:text-base'>
										{result.whatWorked}
									</p>
								</section>
							)}

							{/* What's Missing */}
							{result.whatsMissing &&
								result.whatsMissing.length > 0 && (
									<section className='bg-white/95 backdrop-blur-sm rounded-xl sm:rounded-2xl shadow-xl border border-gray-100 p-4 sm:p-6 md:p-8'>
										<h2 className='text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 sm:mb-4'>
											What&apos;s Missing
										</h2>
										<ul className='space-y-2 sm:space-y-3'>
											{result.whatsMissing.map(
												(item, index) => (
													<li
														key={index}
														className='text-gray-900 flex items-start text-sm sm:text-base'>
														<span className='mr-2 sm:mr-3 text-gray-400 mt-1'>
															•
														</span>
														<span className='leading-relaxed'>
															{item}
														</span>
													</li>
												)
											)}
										</ul>
									</section>
								)}

							{/* Quick Takeaways */}
							{result.quickTakeaways &&
								result.quickTakeaways.length > 0 && (
									<section className='bg-white/95 backdrop-blur-sm rounded-xl sm:rounded-2xl shadow-xl border border-gray-100 p-4 sm:p-6 md:p-8'>
										<h2 className='text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 sm:mb-4'>
											Quick Takeaways
										</h2>
										<ul className='space-y-2 sm:space-y-3'>
											{result.quickTakeaways.map(
												(takeaway, index) => (
													<li
														key={index}
														className='text-gray-900 flex items-start text-sm sm:text-base'>
														<span className='mr-2 sm:mr-3 text-gray-400 mt-1'>
															•
														</span>
														<span className='leading-relaxed'>
															{takeaway}
														</span>
													</li>
												)
											)}
										</ul>
									</section>
								)}

							{/* Uncertainty Signal */}
							{result.uncertaintySignal && (
								<section className='bg-white/95 backdrop-blur-sm rounded-xl sm:rounded-2xl shadow-xl border border-gray-100 p-4 sm:p-6 md:p-8'>
									<p className='text-xs sm:text-sm text-gray-600 italic leading-relaxed'>
										{result.uncertaintySignal}
									</p>
								</section>
							)}
						</div>
					)}
				</div>

				{/* Footer */}
				<footer className='mt-16 sm:mt-20 md:mt-24 pb-8 sm:pb-12 text-center'>
					<p className='text-white/80 text-sm sm:text-base mb-4'>
						Built with <span className='text-red-400'>♥</span> by
						Vanshika
					</p>
					<div className='flex items-center justify-center gap-4'>
						<a
							href='https://www.linkedin.com/in/vanshikarana/'
							target='_blank'
							rel='noopener noreferrer'
							className='text-white/70 hover:text-white transition-colors'
							aria-label='LinkedIn'>
							<svg
								className='w-5 h-5 sm:w-6 sm:h-6'
								fill='currentColor'
								viewBox='0 0 24 24'
								aria-hidden='true'>
								<path d='M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z' />
							</svg>
						</a>
						<a
							href='https://x.com/aahiknsv'
							target='_blank'
							rel='noopener noreferrer'
							className='text-white/70 hover:text-white transition-colors'
							aria-label='Twitter'>
							<svg
								className='w-5 h-5 sm:w-6 sm:h-6'
								fill='currentColor'
								viewBox='0 0 24 24'
								aria-hidden='true'>
								<path d='M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z' />
							</svg>
						</a>
					</div>
				</footer>
			</div>
		</div>
	);
}
