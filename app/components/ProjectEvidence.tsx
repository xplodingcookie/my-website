import type { CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";
import Project from "./Project";

const report = "/Optimising_Daily_Revenue_Dong_Li.pdf";
const linear = 0.822124;
const neural = 0.839894;
// Where a score falls along the axis, which runs from 0 to 1.
const at = (value: number) => ({ "--at": `${value * 100}%` }) as CSSProperties;

export default function ProjectEvidence() {
  return (
    <>
      <article className="work">
        <div className="work-copy">
          <p className="work-eyebrow">NYC taxi analysis · 2024</p>
          <h3 className="work-title">
            <a href={report} target="_blank" rel="noopener noreferrer">
              Taxi Revenue Optimisation<span className="work-stop" aria-hidden="true">.</span>
            </a>
          </h3>
          <p className="work-standfirst">
            From 20 million trip records to a daily fare prediction.
          </p>
          <p className="work-text">
            For a uni project in 2024, I combined New York taxi and weather data
            to predict the average daily fare in each pickup zone. I started
            with 20.12 million trips and had 17.93 million after cleaning.
          </p>
          <p className="work-text">
            I took trip time, distance and direct fare proxies out of the
            inputs, because they would have leaked the answer. The traffic
            counts were sparse, so I only explored them and didn’t fill in the
            gaps. Both models trained on October 2022 to March 2023, then had to
            predict the April to June that followed.
          </p>
          <p className="work-text">
            The neural network fits better by 0.018. That’s a small gain, and
            it’s harder to interpret.
          </p>
          <a href={report} target="_blank" rel="noopener noreferrer" className="work-link">
            Read the report (PDF) <ArrowUpRight size={18} aria-hidden="true" />
          </a>
        </div>

        <figure className="fit">
          <h4>Predicting average daily fare</h4>
          <p className="fit-measure">
            <span className="math"><var>R</var><sup>2</sup></span> on April to
            June 2023. Higher is better.
          </p>
          <div className="fit-plot" style={at(linear)}>
            <div className="fit-row">
              <p>Linear regression <strong>0.822</strong></p>
              <div className="fit-track"><span className="fit-linear" /></div>
            </div>
            <div className="fit-row">
              <p>Neural network <strong>0.840</strong></p>
              <div className="fit-track" style={at(neural)}>
                <span className="fit-neural" />
              </div>
            </div>
            <div className="fit-drop" aria-hidden="true" />
          </div>
          <div className="fit-axis" aria-hidden="true">
            <span>0</span><span>0.5</span><span>1</span>
          </div>
          <dl className="fit-pipeline">
            <div>
              <dt>Raw trips</dt>
              <dd>20.12m</dd>
            </div>
            <div>
              <dt>After cleaning</dt>
              <dd>17.93m</dd>
            </div>
          </dl>
          <figcaption className="fit-note">
            Replotted from my report, pp.&nbsp;2&nbsp;&amp;&nbsp;7–8. These are
            model evaluation results, not measured changes in driver income.{" "}
            <a href={`${report}#page=7`} target="_blank" rel="noopener noreferrer">
              See the results
            </a>
          </figcaption>
        </figure>
      </article>
      <Project />
    </>
  );
}
